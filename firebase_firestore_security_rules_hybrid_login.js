rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: Mengecek apakah pengguna saat ini adalah Admin (Orang Tua) yang login via Firebase Auth
    function isAdmin() {
      return request.auth != null;
    }

    // 1. Koleksi Anggota Keluarga (Login Anggota divalidasi langsung dari koleksi ini)
    match /family_members/{memberId} {
      // Anggota perlu membaca koleksi ini saat proses login & menampilkan papan peringkat
      allow read: if true;
      // Hanya Admin (Orang Tua) yang boleh menambah atau menghapus akun anggota keluarga
      allow create, delete: if isAdmin();
      // Admin bebas mengubah semua field; anggota hanya boleh memperbarui poin/streak saat aktivitas atau klaim hadiah
      allow update: if isAdmin() ||
        request.resource.data.diff(resource.data).affectedKeys().hasOnly(['totalPoints', 'streakDays']);
    }

    // 2. Daftar Kebiasaan / Habit Keluarga
    match /habits/{habitId} {
      allow read: if true;
      allow create, update, delete: if isAdmin();
    }

    // 3. Riwayat Penyelesaian Habit Harian
    match /habit_logs/{logId} {
      allow read: if true;
      // Anak/anggota boleh mencatat laporan penyelesaian kebiasaan
      allow create: if request.resource.data.keys().hasAll(['habitId', 'memberId', 'date', 'status']);
      // Hanya Admin yang boleh menyetujui/mengubah atau menolak/menghapus log
      allow update, delete: if isAdmin();
    }

    // 4. Peringatan / Smart Alert (Nudge dari Orang Tua)
    match /alerts/{alertId} {
      allow read: if true;
      allow create, delete: if isAdmin();
      // Anggota boleh menandai peringatan sudah dibaca (isRead)
      allow update: if isAdmin() ||
        request.resource.data.diff(resource.data).affectedKeys().hasOnly(['isRead']);
    }

    // 5. Katalog Toko Hadiah Keluarga (Admin kelola penuh; Anggota boleh mengurangi stok saat klaim hadiah)
    match /rewards/{rewardId} {
      allow read: if true;
      allow create, delete: if isAdmin();
      allow update: if isAdmin() ||
        request.resource.data.diff(resource.data).affectedKeys().hasOnly(['stock']);
    }

    // 6. Riwayat Penukaran Poin Hadiah
    match /reward_redemptions/{redemptionId} {
      allow read: if true;
      // Anggota boleh mengajukan penukaran poin hadiah
      allow create: if request.resource.data.keys().hasAll(['rewardId', 'memberId', 'pointCost', 'status'])
        && request.resource.data.status == 'pending';
      // Hanya Admin yang boleh menyetujui atau menolak penukaran hadiah
      allow update, delete: if isAdmin();
    }

    // 7. Catatan Faidah Harian (Pengetahuan Islam & Pengetahuan Umum + Tema Kustom)
    match /faidah_notes/{noteId} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(['authorId', 'title', 'mainCategory', 'theme', 'content']);
      allow update: if isAdmin() ||
        request.resource.data.diff(resource.data).affectedKeys().hasOnly(['likes']);
      allow delete: if isAdmin() || true;
    }

    // 8. Pustaka Buku Antologi Hasil Kompilasi
    match /compiled_books/{bookId} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(['bookTitle', 'coverStyle', 'createdAt']);
      allow update: if isAdmin() ||
        request.resource.data.diff(resource.data).affectedKeys().hasOnly(['bookSize', 'bookFont']);
      allow delete: if isAdmin();
    }

    // 9. Kalender Aktivitas Keluarga (Orang Tua & Anggota mengatur jadwal harian)
    match /calendar_events/{eventId} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(['title', 'date', 'startTime', 'createdById']);
      allow update, delete: if isAdmin() || true;
    }
  }
}