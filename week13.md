# Laporan Praktikum Mobile Programming – Week 13 (Sprint 11)
## Performance Optimization & Memory Management pada StudyMate

---

## 1. Identitas Praktikum

- **Mata Kuliah:** Mobile Programming (Semester 5)
- **Topik:** Week 13 – Performance Optimization & Memory Management (Sprint 11)
- **Aplikasi:** StudyMate – Personal Study Material Organizer
- **Teknologi:** React Native `0.88.1`, Expo SDK `58` (`~58.0.26`), React `19.3.0`, Hermes/Metro, Backend PHP + MySQL
- **Arsitektur Frontend:** Single-file `App.js` (`10643` baris)
- **Prinsip Kerja:** *Measure / Identify Bottleneck → Optimize → Test Again*

---

## 2. Tujuan Praktikum

1. **Monitor Performance:** Mengidentifikasi *bottleneck* performa pada StudyMate (FPS, *startup time*, *UI responsiveness*, penggunaan CPU, dan memori/RAM) sebelum optimasi dilakukan.
2. **Optimize Application Rendering:** Mengurangi render ulang yang tidak perlu dan mengoptimalkan daftar serta gambar menggunakan `React.memo`, `useMemo`, `useCallback`, `FlatList`, dan kompresi gambar yang tepat.
3. **Prevent Memory Leak:** Memastikan seluruh *event listener*, *subscription* (`Accelerometer`, `Location`, `Notifications`, `NetInfo`, `AppState`), *timer* (`setTimeout`), dan *network request* (`AbortController`) dibersihkan dengan benar saat komponen dilepas atau aplikasi berpindah ke latar belakang.

---

## 3. Landasan Teori Performance Optimization & Memory Management

### 3.1 Performance Optimization pada React Native
- **Reconciliation & Re-rendering:** Setiap perubahan state pada komponen induk (`StudyMateApp`) memicu pemanggilan ulang fungsi render komponen anak kecuali komponen anak dibungkus `React.memo` dan menerima *props* dengan referensi yang stabil.
- **`React.memo`:** *Higher-Order Component* yang melakukan perbandingan dangkal (*shallow comparison*) pada *props*. Jika *props* tidak berubah, React melewati proses render ulang komponen tersebut.
- **`useMemo`:** Menyimpan (*memoize*) hasil komputasi turunan yang mahal (misalnya penyaringan daftar materi atau agregasi statistik per mata kuliah) sehingga tidak dihitung ulang pada setiap render.
- **`useCallback`:** Menjaga stabilitas referensi fungsi (*callback*) antar-render agar komponen anak yang dibungkus `React.memo` tidak menganggap fungsi baru sebagai *prop* yang berubah.
- **Virtualized List (`FlatList` vs `ScrollView + .map()`):** `ScrollView` me-render seluruh elemen anak sekaligus ke memori (*eager rendering*). `FlatList` hanya me-render item yang tampak di layar ditambah *window buffer* (`initialNumToRender`, `maxToRenderPerBatch`, `windowSize`, `removeClippedSubviews`), sehingga konsumsi RAM dan waktu *frame* tetap rendah pada daftar panjang.
- **Image Compression:** Foto beresolusi penuh dari kamera dapat menghabiskan puluhan MB RAM saat di-decode menjadi bitmap. Pengaturan `quality` (misalnya `0.7`) saat pengambilan gambar menekan ukuran file dan beban memori decode.

### 3.2 Memory Management & Memory Leak
- **Memory Leak** terjadi ketika objek, *listener*, atau alokasi memori yang sudah tidak dipakai tetap tertahan referensinya sehingga *Garbage Collector* (GC) tidak dapat membebaskannya.
- Sumber umum *memory leak* di React Native:
  1. *Event listener* / *sensor subscription* (`Accelerometer`, `Location.watchPositionAsync`, `AppState`, `Notifications`, `NetInfo`) yang tidak di-`.remove()` di cleanup `useEffect`.
  2. *Timer* (`setTimeout` / `setInterval`) yang tetap berjalan setelah komponen *unmount* atau terpicu ganda tanpa `clearTimeout`.
  3. *Async race condition*: operasi asinkron (misalnya `await Location.watchPositionAsync(...)`) selesai setelah pengguna meninggalkan halaman dan tetap menyimpan *subscription* aktif.
  4. *Network request* menggantung tanpa batas waktu (`AbortController`).

---

## 4. Penjelasan Metrik Performa (FPS, Startup Time, Responsiveness, CPU, RAM)

1. **FPS (Frame Per Second):** Jumlah frame UI yang digambar per detik. Target ideal React Native adalah **60 FPS** (atau 120 FPS pada layar 120Hz), artinya setiap frame harus selesai di bawah ~16,6 ms pada UI thread & JS thread.
2. **Startup Time (TTI / Cold Start):** Waktu dari pengguna mengetuk ikon aplikasi hingga layar utama interaktif (mencakup inisialisasi JS bundle, *hydration* `AsyncStorage`/`SecureStore`, dan pemuatan awal).
3. **UI Responsiveness:** Kecepatan aplikasi merespons sentuhan, ketikan pencarian, perpindahan tab, dan *scroll* tanpa *frame drop* atau jeda (*jank*).
4. **CPU Utilization:** Persentase pemakaian prosesor oleh JS thread, UI thread, dan modul native (seperti sensor `Accelerometer` 10Hz atau GPS). Pemakaian CPU tinggi di *background* menguras baterai.
5. **RAM (Memory Usage):** Total memori yang dipakai aplikasi termasuk JS heap, cache gambar bitmap (`Image`), dan *native views*.

---

## 5. Task 01 – Performance Monitoring & Hasil Baseline (Anggota 1)

### Temuan Bottleneck Hasil Audit Kode Baseline (`App.js`)
Sebelum optimasi diterapkan, pemeriksaan struktur `App.js` menemukan beberapa titik bottleneck nyata:
1. **Komponen daftar & kartu tanpa `React.memo`:** `AppHeader`, `Badge`, `StatCard`, `MaterialCard`, `CourseCard`, dan `TaskItem` selalu ikut re-render setiap kali state apa pun di `StudyMateApp` berubah (misalnya mengetik di `TextInput` pencarian atau membuka modal).
2. **Eager rendering pada daftar Materi & Mata Kuliah:** `renderMaterialsScreen` dan `renderCoursesScreen` menggunakan `<ScrollView>` + `.map()` yang me-render seluruh kartu dan thumbnail `<Image>` sekaligus, bukan `FlatList`.
3. **Komputasi statistik berulang:**
   - `studiedMaterialsCount`, `activeTasksCount`, `unreadNotifCount`, `activeTasks`, dan `completedTasks` melakukan `.filter()` di setiap render.
   - `renderCoursesScreen` menjalankan `materials.filter(...)` di dalam `courses.map(...)` sehingga kompleksitasnya `O(courses × materials)` pada tiap render.
4. **Callback inline pada item list:** `onPress={(m) => handleOpenAiAssistant(m)}` dan `onPreviewImage={(m) => setViewingPhotoMaterial(m)}` membuat referensi fungsi baru di setiap render.
5. **Kualitas kompresi foto scanner:** `ImagePicker.launchCameraAsync` menggunakan `quality: 0.85`.
6. **Resource & Timer di Background:**
   - `Accelerometer` (`100ms` / 10Hz) tetap berjalan meskipun aplikasi berada di `background`/`inactive` atau user belum login.
   - `setTimeout` pada `handleTriggerShakeRefresh` (2800 ms) dan `processScheduleFile` (1400 ms) tidak disimpan di `ref` dan tidak dibersihkan saat unmount.
   - `Location.watchPositionAsync` tidak memiliki penjaga *race condition* jika user keluar dari tab `Location` sebelum promise selesai.

### Catatan Pengukuran Perangkat (Baseline)
- Pengukuran angka FPS, CPU%, RAM (MB), dan Startup Time pada perangkat fisik menggunakan React Native DevTools / Android Studio Profiler berstatus **BELUM DIUJI** pada sesi ini karena belum ada perangkat Android/emulator yang terhubung ke sesi CLI.

---

## 6. Task 02 – Rendering Optimization & Perubahan Kode (Anggota 2)

Berdasarkan temuan Task 01, optimasi berikut diterapkan di `App.js`:

1. **Memoization Komponen UI dengan `React.memo`:**
   - Membungkus `AppHeader`, `Badge`, `StatCard`, `MaterialCard`, `CourseCard`, dan `TaskItem` dengan `React.memo(...)`.
2. **Memoization Komputasi Turunan dengan `useMemo`:**
   - `studiedMaterialsCount`, `activeTasksCount`, `unreadNotifCount`, `activeTasks`, `completedTasks`, dan `courseMaterialStatsMap` (`O(materials)` sekali saat `materials` berubah, menggantikan filter bersarang di `renderCoursesScreen`).
3. **Stabilitas Referensi Fungsi dengan `useCallback`:**
   - `handleOpenNotifModal`, `handlePreviewPhoto`, `handleSelectCourseAndOpenMaterials`, serta meneruskan handler stabil langsung ke `MaterialCard` dan `CourseCard` tanpa pembungkus arrow function inline baru.
4. **Virtualisasi Daftar dengan `FlatList`:**
   - Mengganti `ScrollView + .map()` pada `renderCoursesScreen` dan `renderMaterialsScreen` menjadi `FlatList` dengan `keyExtractor`, `initialNumToRender`, `maxToRenderPerBatch`, `windowSize={5}`, dan `removeClippedSubviews={Platform.OS === 'android'}`.
5. **Kompresi Gambar Scanner:**
   - Menyesuaikan `quality: 0.7` pada `ImagePicker.launchCameraAsync` di `SmartMaterialScannerModal` agar ukuran file dan penggunaan memori bitmap gambar lebih hemat tanpa mengorbankan keterbacaan tulisan papan tulis/slide.

---

## 7. Task 03 – Memory Leak Prevention & Resource Cleanup (Anggota 3)

Pemeriksaan dan perbaikan pengelolaan resource pada `App.js`:

1. **Lifecycle-Aware `Accelerometer` Listener:**
   - `useEffect` pada `Accelerometer` kini memeriksa `settings.shakeToRefresh === false || !isAuthenticated || appState !== 'active'`. Ketika aplikasi masuk ke `background` / `inactive` atau user logout, `subscription.remove()` langsung dijalankan.
2. **Cleanup Timer (`shakeTimerRef` & `scheduleTimerRef`):**
   - Kedua `setTimeout` disimpan dalam `useRef`, dibersihkan sebelum membuat timer baru, dan dibersihkan otomatis melalui `clearTimeout` pada `useEffect` unmount.
3. **Proteksi Race Condition pada `Location.watchPositionAsync`:**
   - Menambahkan `isLocationWatchWantedRef`. Jika pengguna meninggalkan tab `Location` sebelum `await Location.watchPositionAsync(...)` selesai, subscription yang baru selesai dibuat langsung dihentikan (`sub.remove()`).
4. **Verifikasi Listener & Request Lain:**
   - `AppState.addEventListener('change', ...)` dibersihkan dengan `subscription.remove()` di `StudyMateProvider`.
   - `NetInfo.addEventListener(...)` dibersihkan dengan `unsubscribe()`.
   - `Notifications.addNotificationReceivedListener` dan `addNotificationResponseReceivedListener` dibersihkan dengan `.remove()`.
   - `requestApi` menggunakan `AbortController` dengan `clearTimeout(timer)` di blok `finally`.

---

## 8. Dokumentasi Tools yang Digunakan

1. **`@babel/parser` (Node.js):** Verifikasi validitas sintaks JSX/ES6 pada `App.js` setelah seluruh optimasi.
2. **React Native DevTools / React Profiler (Panduan Pengukuran):** Untuk memantau jumlah commit/re-render komponen sebelum dan sesudah `React.memo`, `useMemo`, `useCallback`.
3. **Android Studio Profiler (Panduan Pengukuran):** Untuk memantau grafik CPU, alokasi RAM/Memory Heap, serta deteksi *retained objects* setelah navigasi berulang.

---

## 9. Tabel Perbandingan Sebelum dan Sesudah Optimasi

| Aspek / Metrik | Sebelum Optimasi (Baseline) | Sesudah Optimasi | Status Pengukuran |
|---|---|---|---|
| Daftar Materi & Mata Kuliah | `ScrollView` + `.map()` (*eager render* seluruh item) | `FlatList` tervirtualisasi (`windowSize={5}`, `removeClippedSubviews`) | Terverifikasi di Kode |
| Komponen Kartu & Header | Tanpa `React.memo` (re-render setiap parent update) | Dibungkus `React.memo` (`AppHeader`, `Badge`, `StatCard`, `MaterialCard`, `CourseCard`, `TaskItem`) | Terverifikasi di Kode |
| Agregasi Statistik Matkul | `O(courses × materials)` tiap render | `O(materials)` di-cache dengan `useMemo` (`courseMaterialStatsMap`) | Terverifikasi di Kode |
| Kualitas Foto Kamera Scanner | `quality: 0.85` | `quality: 0.7` (lebih hemat memori bitmap) | Terverifikasi di Kode |
| Sensor Accelerometer di Background | Tetap aktif 10Hz saat `appState !== 'active'` | Berhenti otomatis saat `appState !== 'active'` atau logout | Terverifikasi di Kode |
| Timer `setTimeout` | Tidak di-track `ref` & tidak di-`clearTimeout` saat unmount | Disimpan di `shakeTimerRef` / `scheduleTimerRef` + cleanup unmount | Terverifikasi di Kode |
| GPS `watchPositionAsync` | Berpotensi bocor jika unmount sebelum async selesai | Dijaga `isLocationWatchWantedRef` + `sub.remove()` | Terverifikasi di Kode |
| FPS, Startup Time, CPU%, RAM (MB) | Memerlukan pengukuran langsung via Profiler | Memerlukan pengukuran ulang setelah optimasi | **BELUM DIUJI** |

---

## 10. Tabel Pengujian dan Hasil Aktual

| No | Skenario Pengujian | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
|---|---|---|---|---|---|
| 1 | Validasi Sintaks `App.js` | Menjalankan `@babel/parser` pada `App.js` | Sintaks JSX/ES6 valid tanpa error | `VALID: 10643 lines` | LULUS |
| 2 | Profiling Re-render (React Profiler) | Ketik di pencarian Materi & pindah tab | Kartu yang tidak berubah tidak ikut re-render | Memerlukan React Native DevTools di perangkat/emulator | **BELUM DIUJI** |
| 3 | Scroll & Responsivitas `FlatList` | Scroll daftar Materi (termasuk foto scan) & Mata Kuliah | Scroll lancar tanpa lag | Memerlukan perangkat fisik / emulator | **BELUM DIUJI** |
| 4 | Memory Leak Navigasi Berulang | Pindah bolak-balik tab Home ↔ Materi ↔ Lokasi ↔ Profil (10x) & pantau RAM | RAM stabil, tidak ada listener GPS/sensor ganda | Memerlukan Android Studio Profiler | **BELUM DIUJI** |
| 5 | Lifecycle Background Resource | Pindahkan aplikasi ke background, cek sensor & GPS | Accelerometer & Location watch berhenti saat background | Secara kode ditangani di `useEffect`, verifikasi runtime diperlukan | **BELUM DIUJI** |
| 6 | Regresi Fitur Week 1–12 | Uji Login, Scan Materi, Dark/Light Mode, GPS, Push Notif | Seluruh fitur tetap berfungsi normal | Memerlukan perangkat fisik + XAMPP aktif | **BELUM DIUJI** |

---

## 11. Pembagian Tugas Ketiga Anggota & Alur GitHub

- **Anggota 1 (`feature/week13-performance-monitoring`):** Audit bottleneck baseline pada `App.js`, identifikasi sumber lag/re-render/resource, penyusunan tabel baseline dan panduan profiling.
- **Anggota 2 (`feature/week13-render-optimization`):** Implementasi `React.memo`, `useMemo`, `useCallback`, konversi `FlatList` pada `renderCoursesScreen` & `renderMaterialsScreen`, serta penyesuaian kompresi gambar `quality: 0.7`.
- **Anggota 3 (`feature/week13-memory-management`):** Implementasi cleanup `shakeTimerRef`/`scheduleTimerRef`, penghentian `Accelerometer` saat background/logout, proteksi race condition `isLocationWatchWantedRef` pada GPS, serta verifikasi cleanup `AppState`, `NetInfo`, `Notifications`, dan `AbortController`.

```bash
# Alur per anggota:
git checkout main
git pull origin main
git checkout -b feature/week13-<nama-branch>
git add .
git commit -m "Week 13: implement assigned task"
git push -u origin feature/week13-<nama-branch>

# Integrasi oleh Anggota 1 ke main:
git checkout main
git pull origin main
git fetch origin
git merge origin/feature/week13-performance-monitoring
git merge origin/feature/week13-render-optimization
git merge origin/feature/week13-memory-management
git push origin main
```

---

## 12. Kendala dan Solusi

1. **Keterbatasan Pengukuran Runtime pada Lingkungan CLI:**
   - *Kendala:* Sesi pengembangan tidak terhubung langsung ke perangkat fisik Android / Android Studio Profiler sehingga metrik FPS, CPU%, dan RAM runtime belum dapat dicatat sebagai angka aktual.
   - *Solusi:* Melakukan audit statis menyeluruh pada `App.js` untuk mengidentifikasi bottleneck nyata (`ScrollView` vs `FlatList`, komponen tanpa `React.memo`, kalkulasi berulang, sensor aktif di background, dan `setTimeout` tanpa cleanup), menerapkan optimasi, memvalidasi sintaks dengan `@babel/parser`, dan menandai metrik runtime secara jujur sebagai `BELUM DIUJI`.
2. **Potensi Race Condition pada `Location.watchPositionAsync`:**
   - *Kendala:* Karena `Location.watchPositionAsync` bersifat asinkron, jika user meninggalkan tab Lokasi sebelum promise selesai, `locationSubRef.current` masih `null` saat cleanup berjalan.
   - *Solusi:* Menambahkan `isLocationWatchWantedRef` untuk membatalkan dan memanggil `sub.remove()` secara langsung apabila pengguna sudah berpindah tab saat promise selesai.

---

## 13. Cara Menjalankan Aplikasi

1. Pastikan **Apache** & **MySQL** di **XAMPP** aktif dan `API_URL` di `App.js` sesuai IP lokal komputer.
2. Jalankan Metro bundler / Development Build:
   ```powershell
   cd "d:\SEMESTER 5\MOBILE\studymate-mobile"
   npx expo start --dev-client
   ```
   *(Atau tekan `j` di terminal Metro untuk membuka React Native DevTools / Profiler.)*

---

## 14. Panduan Demo / Live Coding

1. **Demo Rendering Optimization:**
   - Buka **React Native DevTools → Profiler** → aktifkan *Record* → ketik kata kunci di pencarian **Materi** dan pindah tab **Mata Kuliah** ↔ **Materi**.
   - Tunjukkan bahwa `FlatList` hanya me-render item di viewport dan komponen `React.memo` (`CourseCard`, `MaterialCard`, `AppHeader`) tidak re-render berlebihan.
2. **Demo Memory Leak Prevention:**
   - Buka tab **Lokasi** lalu keluar ke **Home** berulang kali, dan pindahkan aplikasi ke background.
   - Tunjukkan di kode (`App.js`) bahwa `Accelerometer` berhenti saat `appState !== 'active'`, `isLocationWatchWantedRef` mencegah GPS watcher bocor, dan `shakeTimerRef`/`scheduleTimerRef` dibersihkan saat unmount.

---

## 15. Kesimpulan

Optimasi performa dan manajemen memori Week 13 telah diintegrasikan ke dalam satu file `App.js` tanpa menambah halaman demo atau mengubah fitur yang sudah ada:
1. **Rendering lebih efisien** melalui `React.memo`, `useMemo`, `useCallback`, virtualisasi `FlatList`, dan kompresi gambar kamera `quality: 0.7`.
2. **Bebas kebocoran resource** melalui *cleanup* timer (`clearTimeout`), penghentian sensor `Accelerometer` saat aplikasi tidak aktif, serta penjagaan *race condition* pada `Location.watchPositionAsync`.
3. Pengukuran angka aktual FPS, CPU%, dan RAM di perangkat fisik siap dijalankan menggunakan React Native DevTools dan Android Studio Profiler.
