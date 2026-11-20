// ==========================================
// 1. LOGIKA HALAMAN LOGIN & REGISTER
// ==========================================
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

function toggleForm(mode) {
    const title = document.getElementById('form-title');
    const subtitle = document.getElementById('form-subtitle');
    const alertBox = document.getElementById('alert-box');
    if (alertBox) alertBox.innerHTML = '';

    if (mode === 'register') {
        loginForm.classList.add('d-none');
        registerForm.classList.remove('d-none');
        title.innerText = 'Buat Akun Baru';
        if (subtitle) subtitle.innerText = 'Lengkapi data diri Anda untuk mulai mencatat keuangan.';
    } else {
        registerForm.classList.add('d-none');
        loginForm.classList.remove('d-none');
        title.innerText = 'Selamat Datang Kembali';
        if (subtitle) subtitle.innerText = 'Silakan masuk ke akun Anda untuk mengelola keuangan.';
    }
}

function showAlert(msg, type = 'danger') {
    const alertBox = document.getElementById('alert-box');
    if (alertBox) {
        alertBox.innerHTML = `<div class="alert alert-${type} py-2 small rounded-3">${msg}</div>`;
    }
}

function togglePassword(inputId, button) {
    const input = document.getElementById(inputId);
    const icon = button.querySelector('i');

    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('bi-eye');
        icon.classList.add('bi-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('bi-eye-slash');
        icon.classList.add('bi-eye');
    }
}

if (registerForm) {
    if (localStorage.getItem('currentUser')) {
        window.location.href = 'dashboard.html';
    }

    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const username = document.getElementById('reg-username').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const email = document.getElementById('reg-email').value.trim().toLowerCase();
        const password = document.getElementById('reg-password').value;

        let users = JSON.parse(localStorage.getItem('users')) || [];

        if (users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
            showAlert('Username sudah terdaftar! Gunakan username lain.');
            return;
        }
        if (users.some(u => u.email && u.email.toLowerCase() === email)) {
            showAlert('Alamat email sudah terdaftar!');
            return;
        }

        users.push({ username, phone, email, password });
        localStorage.setItem('users', JSON.stringify(users));

        registerForm.reset();
        toggleForm('login');
        showAlert('Pendaftaran berhasil! Silakan masuk menggunakan username atau email Anda.', 'success');
    });
}

if (loginForm) {
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const identifier = document.getElementById('login-identifier').value.trim().toLowerCase();
        const password = document.getElementById('login-password').value;

        let users = JSON.parse(localStorage.getItem('users')) || [];
        const validUser = users.find(u => 
            (u.username.toLowerCase() === identifier || (u.email && u.email.toLowerCase() === identifier)) &&
            u.password === password
        );

        if (validUser) {
            localStorage.setItem('currentUser', validUser.username);
            window.location.href = 'dashboard.html';
        } else {
            showAlert('Username/Email atau password salah! Pastikan Anda sudah mendaftar.');
        }
    });
}

// ==========================================
// 2. LOGIKA HALAMAN DASHBOARD MULTI-MENU
// ==========================================
const transaksiForm = document.getElementById('transaksi-form');

if (transaksiForm) {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
    }

    document.getElementById('user-display').innerText = currentUser;
    document.getElementById('tanggal').valueAsDate = new Date();

    const storageKey = `transaksi_${currentUser}`;
    const targetKey = `target_${currentUser}`;
    let chartInstance = null;
    const editModal = new bootstrap.Modal(document.getElementById('editModal'));
    const targetModal = new bootstrap.Modal(document.getElementById('targetModal'));

    function formatRupiah(angka) {
        return 'Rp ' + angka.toLocaleString('id-ID');
    }

    // Navigasi Pindah Menu Sidebar
    const pageInfo = {
        ringkasan: { title: 'Ringkasan Keuangan', subtitle: 'Pantau kondisi arus kas dan target tabungan Anda' },
        catat: { title: 'Catat Transaksi Baru', subtitle: 'Tambahkan pemasukan atau pengeluaran baru' },
        riwayat: { title: 'Riwayat & Filter Transaksi', subtitle: 'Cari, saring, edit, atau ekspor catatan keuangan' },
        backup: { title: 'Cadangan Data', subtitle: 'Amankan atau pulihkan data transaksi Anda' },
        profil: { title: 'Profil & Keamanan Akun', subtitle: 'Lihat informasi akun dan perbarui password' }
    };

    window.switchPage = function(pageName) {
        document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('d-none'));
        document.querySelectorAll('.nav-menu-btn').forEach(btn => btn.classList.remove('active'));

        document.getElementById(`page-${pageName}`).classList.remove('d-none');
        document.getElementById(`nav-${pageName}`).classList.add('active');

        document.getElementById('page-title').innerText = pageInfo[pageName].title;
        document.getElementById('page-subtitle').innerText = pageInfo[pageName].subtitle;

        document.getElementById('sidebar').classList.remove('show');
        if (pageName === 'catat') updateLivePreview();
    };

    window.toggleSidebar = function() {
        document.getElementById('sidebar').classList.toggle('show');
    };

    // ==========================================
    // INTERAKSI FORM FINTECH & LIVE RECEIPT PREVIEW
    // ==========================================
    window.pilihJenisTransaksi = function(jenis) {
        document.getElementById('jenis').value = jenis;
        const btnMasuk = document.getElementById('btn-type-masuk');
        const btnKeluar = document.getElementById('btn-type-keluar');
        const btnSimpan = document.getElementById('btn-simpan-transaksi');

        if (jenis === 'masuk') {
            btnMasuk.classList.add('active-masuk');
            btnKeluar.classList.remove('active-keluar');
            btnSimpan.className = 'btn btn-success w-100 py-3 fs-6 shadow';
            btnSimpan.innerHTML = '<i class="bi bi-check2-circle me-1"></i> Simpan Uang Masuk';
        } else {
            btnKeluar.classList.add('active-keluar');
            btnMasuk.classList.remove('active-masuk');
            btnSimpan.className = 'btn btn-danger w-100 py-3 fs-6 shadow';
            btnSimpan.innerHTML = '<i class="bi bi-check2-circle me-1"></i> Simpan Uang Keluar';
        }
        updateLivePreview();
    };

    window.pilihKategori = function(element, namaKategori) {
        document.getElementById('kategori').value = namaKategori;
        document.querySelectorAll('.cat-chip').forEach(chip => chip.classList.remove('selected'));
        element.classList.add('selected');
        updateLivePreview();
    };

    window.tambahNominalCepat = function(nilai) {
        const input = document.getElementById('nominal');
        const sekarang = parseInt(input.value) || 0;
        input.value = sekarang + nilai;
        updateLivePreview();
    };

    window.resetNominalInput = function() {
        document.getElementById('nominal').value = '';
        updateLivePreview();
    };

    window.updateLivePreview = function() {
        const jenis = document.getElementById('jenis').value;
        const nominal = parseInt(document.getElementById('nominal').value) || 0;
        const kategori = document.getElementById('kategori').value;
        const tanggal = document.getElementById('tanggal').value || '-';
        const keterangan = document.getElementById('keterangan').value.trim() || 'Belum diisi...';

        const allData = JSON.parse(localStorage.getItem(storageKey)) || [];
        let saldoSaatIni = 0;
        allData.forEach(item => {
            saldoSaatIni += (item.jenis === 'masuk' ? item.nominal : -item.nominal);
        });
        const estimasiAkhir = jenis === 'masuk' ? (saldoSaatIni + nominal) : (saldoSaatIni - nominal);

        const badgeEl = document.getElementById('preview-badge');
        if (jenis === 'masuk') {
            badgeEl.className = 'badge bg-success px-3 py-1 rounded-pill mb-2';
            badgeEl.innerText = 'UANG MASUK (+)';
        } else {
            badgeEl.className = 'badge bg-danger px-3 py-1 rounded-pill mb-2';
            badgeEl.innerText = 'UANG KELUAR (-)';
        }

        document.getElementById('preview-nominal').innerText = formatRupiah(nominal);
        document.getElementById('preview-tanggal').innerText = tanggal;
        document.getElementById('preview-kategori').innerText = kategori;
        document.getElementById('preview-keterangan').innerText = keterangan;
        document.getElementById('preview-estimasi-saldo').innerText = formatRupiah(estimasiAkhir);
    };

    // ==========================================
    // TARGET TABUNGAN (MODAL POP-UP)
    // ==========================================
    window.bukaModalTarget = function() {
        const currentTarget = JSON.parse(localStorage.getItem(targetKey)) || { nama: '', nominal: '' };
        document.getElementById('input-target-nama').value = currentTarget.nama;
        document.getElementById('input-target-nominal').value = currentTarget.nominal;
        targetModal.show();
    };

    document.getElementById('target-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const namaBaru = document.getElementById('input-target-nama').value.trim();
        const nominalBaru = parseInt(document.getElementById('input-target-nominal').value);

        if (!namaBaru || isNaN(nominalBaru) || nominalBaru <= 0) return;

        localStorage.setItem(targetKey, JSON.stringify({ nama: namaBaru, nominal: nominalBaru }));
        targetModal.hide();
        renderData();
    });

    function updateTargetUI(saldoSaatIni) {
        const targetData = JSON.parse(localStorage.getItem(targetKey));
        const labelEl = document.getElementById('target-label');
        const barEl = document.getElementById('target-progress-bar');
        const saldoNowEl = document.getElementById('target-saldo-now');
        const nominalTextEl = document.getElementById('target-nominal-text');

        saldoNowEl.innerText = formatRupiah(Math.max(0, saldoSaatIni));

        if (!targetData) {
            labelEl.innerText = 'Klik "Atur Target" untuk menentukan tujuan menabung';
            nominalTextEl.innerText = 'Rp 0';
            barEl.style.width = '0%';
            barEl.innerText = '0%';
            return;
        }

        labelEl.innerText = `Tujuan: ${targetData.nama}`;
        nominalTextEl.innerText = formatRupiah(targetData.nominal);

        const persen = Math.min(100, Math.max(0, Math.round((saldoSaatIni / targetData.nominal) * 100)));
        barEl.style.width = `${persen}%`;
        barEl.innerText = `${persen}%`;
    }

    // Grafik Chart.js
    function updateGrafik(totalMasuk, totalKeluar) {
        const canvas = document.getElementById('grafik-keuangan');
        const pesanGrafik = document.getElementById('pesan-grafik');
        if (!canvas) return;

        if (totalMasuk === 0 && totalKeluar === 0) {
            canvas.style.display = 'none';
            pesanGrafik.classList.remove('d-none');
            return;
        } else {
            canvas.style.display = 'block';
            pesanGrafik.classList.add('d-none');
        }

        if (chartInstance) chartInstance.destroy();

        const ctx = canvas.getContext('2d');
        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Uang Masuk', 'Uang Keluar'],
                datasets: [{
                    data: [totalMasuk, totalKeluar],
                    backgroundColor: ['#10b981', '#ef4444'],
                    borderColor: '#ffffff',
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: {
                    legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } },
                    tooltip: {
                        callbacks: {
                            label: function(ctx) {
                                const val = ctx.raw || 0;
                                const total = totalMasuk + totalKeluar;
                                const persen = total > 0 ? Math.round((val / total) * 100) : 0;
                                return ` ${ctx.label}: ${formatRupiah(val)} (${persen}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Render Keseluruhan Data
    window.renderData = function() {
        const allData = JSON.parse(localStorage.getItem(storageKey)) || [];

        let grandMasuk = 0;
        let grandKeluar = 0;
        allData.forEach(item => {
            if (item.jenis === 'masuk') grandMasuk += item.nominal;
            else grandKeluar += item.nominal;
        });
        const grandSaldo = grandMasuk - grandKeluar;

        document.getElementById('total-masuk').innerText = formatRupiah(grandMasuk);
        document.getElementById('total-keluar').innerText = formatRupiah(grandKeluar);
        document.getElementById('sisa-saldo').innerText = formatRupiah(grandSaldo);

        updateGrafik(grandMasuk, grandKeluar);
        updateTargetUI(grandSaldo);

        // Render 5 Aktivitas Terakhir
        const listTerbaru = document.getElementById('list-terbaru');
        listTerbaru.innerHTML = '';
        if (allData.length === 0) {
            listTerbaru.innerHTML = '<small class="text-muted text-center py-3">Belum ada transaksi tercatat.</small>';
        } else {
            allData.slice(0, 5).forEach(item => {
                const isMasuk = item.jenis === 'masuk';
                listTerbaru.innerHTML += `
                    <div class="d-flex justify-content-between align-items-center p-2 rounded-3 bg-light">
                        <div class="d-flex align-items-center gap-2">
                            <span class="badge ${isMasuk ? 'bg-success' : 'bg-danger'} rounded-circle p-2">
                                <i class="bi ${isMasuk ? 'bi-arrow-down-left' : 'bi-arrow-up-right'}"></i>
                            </span>
                            <div>
                                <div class="fw-semibold small">${item.keterangan}</div>
                                <small class="text-muted" style="font-size: 0.72rem;">${item.tanggal} • ${item.kategori || 'Umum'}</small>
                            </div>
                        </div>
                        <span class="fw-bold small ${isMasuk ? 'text-success' : 'text-danger'}">
                            ${isMasuk ? '+' : '-'} ${formatRupiah(item.nominal)}
                        </span>
                    </div>
                `;
            });
        }

        // Render Tabel Riwayat & Filter
        const keyword = document.getElementById('filter-cari').value.toLowerCase().trim();
        const filterBulan = document.getElementById('filter-bulan').value;
        const filterJenis = document.getElementById('filter-jenis').value;
        const filterKategori = document.getElementById('filter-kategori').value;

        const tbody = document.getElementById('tabel-transaksi');
        tbody.innerHTML = '';

        let filterMasuk = 0;
        let filterKeluar = 0;
        let jumlahTampil = 0;

        allData.forEach((item, originalIndex) => {
            const kat = item.kategori || 'Lainnya';
            const cocokKeterangan = item.keterangan.toLowerCase().includes(keyword);
            const cocokBulan = !filterBulan || item.tanggal.startsWith(filterBulan);
            const cocokJenis = filterJenis === 'semua' || item.jenis === filterJenis;
            const cocokKategori = filterKategori === 'semua' || kat === filterKategori;

            if (cocokKeterangan && cocokBulan && cocokJenis && cocokKategori) {
                jumlahTampil++;
                if (item.jenis === 'masuk') filterMasuk += item.nominal;
                else filterKeluar += item.nominal;

                const badge = item.jenis === 'masuk'
                    ? '<span class="badge bg-success bg-opacity-10 text-success px-3 py-1 rounded-pill">Masuk</span>'
                    : '<span class="badge bg-danger bg-opacity-10 text-danger px-3 py-1 rounded-pill">Keluar</span>';

                tbody.innerHTML += `
                    <tr>
                        <td class="text-muted small">${item.tanggal}</td>
                        <td><span class="badge bg-secondary bg-opacity-10 text-dark fw-normal">${kat}</span></td>
                        <td class="fw-semibold">${item.keterangan}</td>
                        <td>${badge}</td>
                        <td class="fw-bold ${item.jenis === 'masuk' ? 'text-success' : 'text-danger'}">
                            ${item.jenis === 'masuk' ? '+' : '-'} ${formatRupiah(item.nominal)}
                        </td>
                        <td class="text-end">
                            <button onclick="bukaModalEdit(${originalIndex})" class="btn btn-outline-warning btn-sm me-1"><i class="bi bi-pencil"></i></button>
                            <button onclick="hapusTransaksi(${originalIndex})" class="btn btn-outline-danger btn-sm"><i class="bi bi-trash"></i></button>
                        </td>
                    </tr>
                `;
            }
        });

        if (jumlahTampil === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Tidak ada data transaksi yang cocok.</td></tr>`;
        }

        document.getElementById('jumlah-data').innerText = `${jumlahTampil} transaksi`;
        document.getElementById('filter-masuk').innerText = formatRupiah(filterMasuk);
        document.getElementById('filter-keluar').innerText = formatRupiah(filterKeluar);
        document.getElementById('filter-selisih').innerText = formatRupiah(filterMasuk - filterKeluar);
        updateLivePreview();
    };

    window.resetFilter = function() {
        document.getElementById('filter-cari').value = '';
        document.getElementById('filter-bulan').value = '';
        document.getElementById('filter-jenis').value = 'semua';
        document.getElementById('filter-kategori').value = 'semua';
        renderData();
    };

    // Simpan Transaksi Baru
    transaksiForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const transaksiBaru = {
            tanggal: document.getElementById('tanggal').value,
            kategori: document.getElementById('kategori').value,
            keterangan: document.getElementById('keterangan').value,
            jenis: document.getElementById('jenis').value,
            nominal: parseInt(document.getElementById('nominal').value)
        };

        const data = JSON.parse(localStorage.getItem(storageKey)) || [];
        data.unshift(transaksiBaru);
        localStorage.setItem(storageKey, JSON.stringify(data));

        document.getElementById('nominal').value = '';
        document.getElementById('keterangan').value = '';
        document.getElementById('tanggal').valueAsDate = new Date();
        renderData();

        const notif = document.getElementById('notif-catat');
        notif.innerHTML = `<div class="alert alert-success py-2 small rounded-3"><i class="bi bi-check-circle-fill me-1"></i> Transaksi berhasil disimpan!</div>`;
        setTimeout(() => notif.innerHTML = '', 2500);
    });

    // Edit & Hapus Transaksi
    window.bukaModalEdit = function(originalIndex) {
        const data = JSON.parse(localStorage.getItem(storageKey)) || [];
        const item = data[originalIndex];
        if (!item) return;

        document.getElementById('edit-index').value = originalIndex;
        document.getElementById('edit-tanggal').value = item.tanggal;
        document.getElementById('edit-kategori').value = item.kategori || 'Lainnya';
        document.getElementById('edit-keterangan').value = item.keterangan;
        document.getElementById('edit-jenis').value = item.jenis;
        document.getElementById('edit-nominal').value = item.nominal;
        editModal.show();
    };

    document.getElementById('edit-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const index = parseInt(document.getElementById('edit-index').value);
        const data = JSON.parse(localStorage.getItem(storageKey)) || [];
        if (data[index]) {
            data[index] = {
                tanggal: document.getElementById('edit-tanggal').value,
                kategori: document.getElementById('edit-kategori').value,
                keterangan: document.getElementById('edit-keterangan').value,
                jenis: document.getElementById('edit-jenis').value,
                nominal: parseInt(document.getElementById('edit-nominal').value)
            };
            localStorage.setItem(storageKey, JSON.stringify(data));
            editModal.hide();
            renderData();
        }
    });

    window.hapusTransaksi = function(originalIndex) {
        if (confirm('Yakin ingin menghapus transaksi ini?')) {
            const data = JSON.parse(localStorage.getItem(storageKey)) || [];
            data.splice(originalIndex, 1);
            localStorage.setItem(storageKey, JSON.stringify(data));
            renderData();
        }
    };

    window.hapusSemuaTransaksi = function() {
        if (confirm('PERINGATAN: Semua riwayat transaksi pada akun ini akan dihapus permanen. Lanjutkan?')) {
            localStorage.removeItem(storageKey);
            renderData();
            alert('Semua transaksi telah dihapus.');
        }
    };

    // Ekspor ke Excel (CSV)
    window.exportCSV = function() {
        const data = JSON.parse(localStorage.getItem(storageKey)) || [];
        if (data.length === 0) {
            alert('Belum ada data untuk diekspor.');
            return;
        }
        let csv = 'Tanggal,Kategori,Keterangan,Jenis,Nominal\n';
        data.forEach(row => {
            const ketAman = `"${row.keterangan.replace(/"/g, '""')}"`;
            csv += `${row.tanggal},"${row.kategori || 'Lainnya'}",${ketAman},${row.jenis},${row.nominal}\n`;
        });
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `laporan_keuangan_${currentUser}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    // Backup & Restore JSON
    window.exportData = function() {
        const data = JSON.parse(localStorage.getItem(storageKey)) || [];
        if (data.length === 0) {
            alert('Belum ada data transaksi untuk di-backup.');
            return;
        }
        const payload = { aplikasi: 'DompetKu', pemilik: currentUser, tanggal_backup: new Date().toISOString().slice(0, 10), transaksi: data };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup_keuangan_${currentUser}_${payload.tanggal_backup}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    window.importData = function(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const parsed = JSON.parse(e.target.result);
                if (!parsed.transaksi || !Array.isArray(parsed.transaksi)) {
                    alert('Format file tidak valid!');
                    return;
                }
                if (confirm(`Pulihkan ${parsed.transaksi.length} transaksi dari file backup?`)) {
                    localStorage.setItem(storageKey, JSON.stringify(parsed.transaksi));
                    renderData();
                    alert('Data berhasil dipulihkan!');
                }
            } catch {
                alert('Gagal membaca file JSON.');
            } finally {
                event.target.value = '';
            }
        };
        reader.readAsText(file);
    };

    // Muat Data Profil & Ganti Password
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userObj = users.find(u => u.username === currentUser);
    if (userObj) {
        document.getElementById('profil-username').innerText = userObj.username;
        document.getElementById('profil-email').innerText = userObj.email || '-';
        document.getElementById('profil-phone').innerText = userObj.phone || '-';
    }

    document.getElementById('ganti-password-form').addEventListener('submit', function(e) {
        e.preventDefault();
        const oldPw = document.getElementById('old-password').value;
        const newPw = document.getElementById('new-password').value;
        const notif = document.getElementById('notif-password');

        const idx = users.findIndex(u => u.username === currentUser);
        if (idx !== -1 && users[idx].password === oldPw) {
            users[idx].password = newPw;
            localStorage.setItem('users', JSON.stringify(users));
            this.reset();
            notif.innerHTML = '<div class="alert alert-success py-2 small">Password berhasil diperbarui!</div>';
        } else {
            notif.innerHTML = '<div class="alert alert-danger py-2 small">Password lama tidak sesuai!</div>';
        }
    });

    window.logout = function() {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    };

    renderData();
}

// ==========================================
// 3. FITUR MODE GELAP (DARK MODE) & PWA INSTALL
// ==========================================
function applyTheme(isDark) {
    const btn = document.getElementById('btn-dark-mode');
    if (isDark) {
        document.body.classList.add('dark-mode');
        if (btn) btn.innerHTML = '<i class="bi bi-sun-fill text-warning me-1"></i> Mode Terang';
    } else {
        document.body.classList.remove('dark-mode');
        if (btn) btn.innerHTML = '<i class="bi bi-moon-stars-fill me-1"></i> Mode Gelap';
    }
}

window.toggleDarkMode = function() {
    const isDarkNow = !document.body.classList.contains('dark-mode');
    localStorage.setItem('dompetku_dark_mode', isDarkNow ? 'true' : 'false');
    applyTheme(isDarkNow);
};

if (localStorage.getItem('dompetku_dark_mode') === 'true') {
    applyTheme(true);
}

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const installBtn = document.getElementById('btn-install-app');
    if (installBtn) installBtn.classList.remove('d-none');
});

window.installPWA = async function() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
        document.getElementById('btn-install-app').classList.add('d-none');
    }
    deferredPrompt = null;
};