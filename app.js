// ==========================================
// 0. LOADING SCREEN HELPER
// ==========================================
function hideLoadingScreen(delay = 350) {
    const loader = document.getElementById('loading-screen');
    if (!loader) return;
    setTimeout(() => {
        loader.classList.add('is-hidden');
    }, delay);
}

function showLoadingScreen(text = 'Memuat...') {
    const loader = document.getElementById('loading-screen');
    if (!loader) return;
    const smallEl = loader.querySelector('small');
    if (smallEl && text) smallEl.innerText = text;
    loader.classList.remove('is-hidden');
}

window.addEventListener('DOMContentLoaded', () => {
    hideLoadingScreen(350);
});

// ==========================================
// 1. DAFTAR ORANG & TAMBAH ORANG (index.html)
// ==========================================
const peopleListEl = document.getElementById('people-list');
const addPersonForm = document.getElementById('add-person-form');
const personSelectSection = document.getElementById('person-select-section');

function getPeople() {
    return JSON.parse(localStorage.getItem('dompetku_titipan_people')) || [];
}

function savePeople(people) {
    localStorage.setItem('dompetku_titipan_people', JSON.stringify(people));
}

function getTitipanKey(personId) {
    return `titipan_${personId}`;
}

function getTargetKey(personId) {
    return `target_titipan_${personId}`;
}

function hitungSaldoPerson(personId) {
    const trx = JSON.parse(localStorage.getItem(getTitipanKey(personId))) || [];
    let masuk = 0;
    let keluar = 0;
    trx.forEach(item => {
        if (item.jenis === 'masuk') masuk += item.nominal;
        else keluar += item.nominal;
    });
    return { masuk, keluar, sisa: masuk - keluar, jumlah: trx.length };
}

function toggleForm(mode) {
    const title = document.getElementById('form-title');
    const subtitle = document.getElementById('form-subtitle');
    const alertBox = document.getElementById('alert-box');
    if (alertBox) alertBox.innerHTML = '';

    if (mode === 'add-person') {
        if (personSelectSection) personSelectSection.classList.add('d-none');
        if (addPersonForm) addPersonForm.classList.remove('d-none');
        if (title) title.innerText = 'Tambah Orang';
        if (subtitle) subtitle.innerText = 'Buat catatan uang titip & ambil terpisah untuk orang ini.';
        const nameInput = document.getElementById('person-name');
        if (nameInput) nameInput.focus();
    } else {
        if (addPersonForm) addPersonForm.classList.add('d-none');
        if (personSelectSection) personSelectSection.classList.remove('d-none');
        if (title) title.innerText = 'Catatan Titip & Ambil';
        if (subtitle) subtitle.innerText = 'Pilih nama orang untuk membuka atau mencatat uang titip & ambil.';
        renderPeopleList();
    }
}

function showAlert(msg, type = 'danger') {
    const alertBox = document.getElementById('alert-box');
    if (alertBox) {
        alertBox.innerHTML = `<div class="alert alert-${type} py-2 small rounded-3">${msg}</div>`;
    }
}

function selectPerson(personId) {
    showLoadingScreen('Membuka laci titipan...');
    localStorage.setItem('activePersonId', personId);
    setTimeout(() => {
        window.location.href = 'dashboard.html';
    }, 200);
}

function deletePerson(event, personId, personName) {
    event.stopPropagation();
    if (!confirm(`Hapus catatan titip & ambil atas nama "${personName}" beserta seluruh riwayatnya?`)) return;

    const updated = getPeople().filter(p => p.id !== personId);
    savePeople(updated);

    localStorage.removeItem(getTitipanKey(personId));
    localStorage.removeItem(getTargetKey(personId));

    if (localStorage.getItem('activePersonId') === personId) {
        localStorage.removeItem('activePersonId');
    }

    renderPeopleList();
    showAlert(`Catatan "${personName}" berhasil dihapus.`, 'success');
}

function renderPeopleList() {
    if (!peopleListEl) return;

    const people = getPeople();
    const totalBannerEl = document.getElementById('total-semua-titipan');
    const jumlahPenitipEl = document.getElementById('jumlah-penitip');

    if (jumlahPenitipEl) {
        jumlahPenitipEl.innerText = `${people.length} orang`;
    }

    if (people.length === 0) {
        if (totalBannerEl) totalBannerEl.innerText = 'Rp 0';
        peopleListEl.innerHTML = `
            <div class="text-center p-4 border rounded-3 bg-light text-muted small">
                <i class="bi bi-person-plus fs-4 d-block mb-1"></i>
                Belum ada daftar orang. Klik <strong>Tambah Orang</strong> untuk mulai mencatat titip & ambil.
            </div>
        `;
        return;
    }

    let totalSemuaSisa = 0;
    peopleListEl.innerHTML = '';

    people.forEach(person => {
        const ringkasan = hitungSaldoPerson(person.id);
        totalSemuaSisa += ringkasan.sisa;

        const initial = (person.name || '?').trim().charAt(0).toUpperCase();
        const safeName = person.name.replace(/'/g, "\\'");

        peopleListEl.innerHTML += `
            <div onclick="selectPerson('${person.id}')" class="person-item-card d-flex justify-content-between align-items-center p-3">
                <div class="d-flex align-items-center gap-3">
                    <div class="person-avatar">${initial}</div>
                    <div>
                        <div class="fw-bold text-dark">${person.name}</div>
                        <small class="text-muted">
                            ${person.note || 'Laci titipan'} • Titip Rp ${ringkasan.masuk.toLocaleString('id-ID')} • Ambil Rp ${ringkasan.keluar.toLocaleString('id-ID')}
                        </small>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <div class="text-end">
                        <small class="d-block text-muted" style="font-size: 0.68rem;">Sisa Titipan</small>
                        <span class="badge ${ringkasan.sisa >= 0 ? 'bg-success' : 'bg-danger'} bg-opacity-10 ${ringkasan.sisa >= 0 ? 'text-success' : 'text-danger'} px-2 py-1">
                            Rp ${ringkasan.sisa.toLocaleString('id-ID')}
                        </span>
                    </div>
                    <button type="button" onclick="deletePerson(event, '${person.id}', '${safeName}')" class="btn btn-outline-danger btn-sm" title="Hapus Orang">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });

    if (totalBannerEl) {
        totalBannerEl.innerText = 'Rp ' + totalSemuaSisa.toLocaleString('id-ID');
    }
}

if (addPersonForm) {
    addPersonForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const nameInput = document.getElementById('person-name');
        const noteInput = document.getElementById('person-note');
        const name = nameInput.value.trim();
        const note = noteInput ? noteInput.value.trim() : '';

        if (!name) {
            showAlert('Nama orang wajib diisi.');
            return;
        }

        const people = getPeople();
        const newPerson = {
            id: 'titip_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            name,
            note
        };

        people.push(newPerson);
        savePeople(people);
        localStorage.setItem('activePersonId', newPerson.id);

        addPersonForm.reset();
        showLoadingScreen('Membuka laci baru...');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 200);
    });
}

if (peopleListEl) {
    renderPeopleList();
}

// ==========================================
// 2. DASHBOARD TITIP & AMBIL PER ORANG (dashboard.html)
// ==========================================
const transaksiForm = document.getElementById('transaksi-form');

if (transaksiForm) {
    const activePersonId = localStorage.getItem('activePersonId');
    const people = getPeople();
    const activePerson = people.find(p => p.id === activePersonId);

    if (!activePerson) {
        localStorage.removeItem('activePersonId');
        window.location.href = 'index.html';
    } else {
        const personName = activePerson.name;
        const userDisplayEl = document.getElementById('user-display');
        if (userDisplayEl) userDisplayEl.innerText = personName;

        const tanggalInput = document.getElementById('tanggal');
        if (tanggalInput) tanggalInput.valueAsDate = new Date();

        const storageKey = getTitipanKey(activePerson.id);
        const targetKey = getTargetKey(activePerson.id);
        let chartInstance = null;

        const editModalEl = document.getElementById('editModal');
        const targetModalEl = document.getElementById('targetModal');
        const editModal = editModalEl ? new bootstrap.Modal(editModalEl) : null;
        const targetModal = targetModalEl ? new bootstrap.Modal(targetModalEl) : null;

        function formatRupiah(angka) {
            return 'Rp ' + angka.toLocaleString('id-ID');
        }

        const pageInfo = {
            ringkasan: { title: `Titipan ${personName}`, subtitle: `Pantau uang titip, ambil, dan sisa titipan ${personName}` },
            catat: { title: `Catat Titip / Ambil - ${personName}`, subtitle: `Catat uang masuk (Titip) atau keluar (Ambil) milik ${personName}` },
            riwayat: { title: `Riwayat - ${personName}`, subtitle: `Cari, saring, edit, atau ekspor catatan titip & ambil ${personName}` },
            backup: { title: `Cadangan Data - ${personName}`, subtitle: `Amankan atau pulihkan data titip & ambil ${personName}` },
            profil: { title: `Info Orang - ${personName}`, subtitle: `Catatan singkat dan detail laci ${personName}` }
        };

        window.switchPage = function(pageName) {
            document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('d-none'));
            document.querySelectorAll('.nav-menu-btn').forEach(btn => btn.classList.remove('active'));

            const targetPage = document.getElementById(`page-${pageName}`);
            const targetNav = document.getElementById(`nav-${pageName}`);
            if (targetPage) targetPage.classList.remove('d-none');
            if (targetNav) targetNav.classList.add('active');

            if (pageInfo[pageName]) {
                const titleEl = document.getElementById('page-title');
                const subEl = document.getElementById('page-subtitle');
                if (titleEl) titleEl.innerText = pageInfo[pageName].title;
                if (subEl) subEl.innerText = pageInfo[pageName].subtitle;
            }

            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.remove('show');
            if (pageName === 'catat') updateLivePreview();
        };

        window.toggleSidebar = function() {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.toggle('show');
        };

        window.pilihJenisTransaksi = function(jenis) {
            document.getElementById('jenis').value = jenis;
            const btnMasuk = document.getElementById('btn-type-masuk');
            const btnKeluar = document.getElementById('btn-type-keluar');
            const btnSimpan = document.getElementById('btn-simpan-transaksi');

            const defaultKategori = jenis === 'masuk' ? 'Titip' : 'Ambil';
            document.getElementById('kategori').value = defaultKategori;
            document.querySelectorAll('.cat-chip').forEach(chip => {
                chip.classList.toggle('selected', chip.innerText.trim() === defaultKategori);
            });

            if (jenis === 'masuk') {
                btnMasuk.classList.add('active-masuk');
                btnKeluar.classList.remove('active-keluar');
                btnSimpan.className = 'btn btn-success w-100 py-3 fs-6 shadow';
                btnSimpan.innerHTML = '<i class="bi bi-check2-circle me-1"></i> Simpan Uang Titip';
            } else {
                btnKeluar.classList.add('active-keluar');
                btnMasuk.classList.remove('active-masuk');
                btnSimpan.className = 'btn btn-danger w-100 py-3 fs-6 shadow';
                btnSimpan.innerHTML = '<i class="bi bi-check2-circle me-1"></i> Simpan Uang Ambil';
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
                badgeEl.innerText = `TITIP (+) • ${personName}`;
            } else {
                badgeEl.className = 'badge bg-danger px-3 py-1 rounded-pill mb-2';
                badgeEl.innerText = `AMBIL (-) • ${personName}`;
            }

            document.getElementById('preview-nominal').innerText = formatRupiah(nominal);
            document.getElementById('preview-tanggal').innerText = tanggal;
            document.getElementById('preview-kategori').innerText = kategori;
            document.getElementById('preview-keterangan').innerText = keterangan;
            document.getElementById('preview-estimasi-saldo').innerText = formatRupiah(estimasiAkhir);
        };

        window.bukaModalTarget = function() {
            const currentTarget = JSON.parse(localStorage.getItem(targetKey)) || { nama: '', nominal: '' };
            document.getElementById('input-target-nama').value = currentTarget.nama;
            document.getElementById('input-target-nominal').value = currentTarget.nominal;
            if (targetModal) targetModal.show();
        };

        const targetForm = document.getElementById('target-form');
        if (targetForm) {
            targetForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const namaBaru = document.getElementById('input-target-nama').value.trim();
                const nominalBaru = parseInt(document.getElementById('input-target-nominal').value);

                if (!namaBaru || isNaN(nominalBaru) || nominalBaru <= 0) return;

                localStorage.setItem(targetKey, JSON.stringify({ nama: namaBaru, nominal: nominalBaru }));
                if (targetModal) targetModal.hide();
                renderData();
            });
        }

        function updateTargetUI(saldoSaatIni) {
            const targetData = JSON.parse(localStorage.getItem(targetKey));
            const labelEl = document.getElementById('target-label');
            const barEl = document.getElementById('target-progress-bar');
            const saldoNowEl = document.getElementById('target-saldo-now');
            const nominalTextEl = document.getElementById('target-nominal-text');

            if (!saldoNowEl || !labelEl || !barEl || !nominalTextEl) return;

            saldoNowEl.innerText = formatRupiah(Math.max(0, saldoSaatIni));

            if (!targetData) {
                labelEl.innerText = `Patokan titipan ${personName} belum diatur`;
                nominalTextEl.innerText = 'Rp 0';
                barEl.style.width = '0%';
                barEl.innerText = '0%';
                return;
            }

            labelEl.innerText = `Patokan: ${targetData.nama}`;
            nominalTextEl.innerText = formatRupiah(targetData.nominal);

            const persen = Math.min(100, Math.max(0, Math.round((saldoSaatIni / targetData.nominal) * 100)));
            barEl.style.width = `${persen}%`;
            barEl.innerText = `${persen}%`;
        }

        function updateGrafik(totalMasuk, totalKeluar) {
            const canvas = document.getElementById('grafik-keuangan');
            const pesanGrafik = document.getElementById('pesan-grafik');
            if (!canvas || typeof Chart === 'undefined') return;

            if (totalMasuk === 0 && totalKeluar === 0) {
                canvas.style.display = 'none';
                if (pesanGrafik) pesanGrafik.classList.remove('d-none');
                return;
            } else {
                canvas.style.display = 'block';
                if (pesanGrafik) pesanGrafik.classList.add('d-none');
            }

            if (chartInstance) chartInstance.destroy();

            const ctx = canvas.getContext('2d');
            chartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['Titip (+)', 'Ambil (-)'],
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

        window.renderData = function() {
            const allData = JSON.parse(localStorage.getItem(storageKey)) || [];

            let grandMasuk = 0;
            let grandKeluar = 0;
            allData.forEach(item => {
                if (item.jenis === 'masuk') grandMasuk += item.nominal;
                else grandKeluar += item.nominal;
            });
            const grandSaldo = grandMasuk - grandKeluar;

            const masukEl = document.getElementById('total-masuk');
            const keluarEl = document.getElementById('total-keluar');
            const saldoEl = document.getElementById('sisa-saldo');
            if (masukEl) masukEl.innerText = formatRupiah(grandMasuk);
            if (keluarEl) keluarEl.innerText = formatRupiah(grandKeluar);
            if (saldoEl) saldoEl.innerText = formatRupiah(grandSaldo);

            updateGrafik(grandMasuk, grandKeluar);
            updateTargetUI(grandSaldo);

            const listTerbaru = document.getElementById('list-terbaru');
            if (listTerbaru) {
                listTerbaru.innerHTML = '';
                if (allData.length === 0) {
                    listTerbaru.innerHTML = '<small class="text-muted text-center py-3">Belum ada catatan titip atau ambil.</small>';
                } else {
                    allData.slice(0, 5).forEach(item => {
                        const isMasuk = item.jenis === 'masuk';
                        listTerbaru.innerHTML += `
                            <div class="d-flex justify-content-between align-items-center p-2 rounded-3 bg-light">
                                <div class="d-flex align-items-center gap-2">
                                    <span class="badge ${isMasuk ? 'bg-success' : 'bg-danger'} rounded-circle p-2">
                                        <i class="bi ${isMasuk ? 'bi-box-arrow-in-down' : 'bi-box-arrow-up'}"></i>
                                    </span>
                                    <div>
                                        <div class="fw-semibold small">${item.keterangan}</div>
                                        <small class="text-muted" style="font-size: 0.72rem;">${item.tanggal} • ${item.kategori || 'Titip'}</small>
                                    </div>
                                </div>
                                <span class="fw-bold small ${isMasuk ? 'text-success' : 'text-danger'}">
                                    ${isMasuk ? '+' : '-'} ${formatRupiah(item.nominal)}
                                </span>
                            </div>
                        `;
                    });
                }
            }

            const keywordEl = document.getElementById('filter-cari');
            const bulanEl = document.getElementById('filter-bulan');
            const jenisEl = document.getElementById('filter-jenis');
            const kategoriEl = document.getElementById('filter-kategori');

            const keyword = keywordEl ? keywordEl.value.toLowerCase().trim() : '';
            const filterBulan = bulanEl ? bulanEl.value : '';
            const filterJenis = jenisEl ? jenisEl.value : 'semua';
            const filterKategori = kategoriEl ? kategoriEl.value : 'semua';

            const tbody = document.getElementById('tabel-transaksi');
            let filterMasuk = 0;
            let filterKeluar = 0;
            let jumlahTampil = 0;

            if (tbody) {
                tbody.innerHTML = '';
                allData.forEach((item, originalIndex) => {
                    const kat = item.kategori || (item.jenis === 'masuk' ? 'Titip' : 'Ambil');
                    const cocokKeterangan = item.keterangan.toLowerCase().includes(keyword);
                    const cocokBulan = !filterBulan || item.tanggal.startsWith(filterBulan);
                    const cocokJenis = filterJenis === 'semua' || item.jenis === filterJenis;
                    const cocokKategori = filterKategori === 'semua' || kat === filterKategori;

                    if (cocokKeterangan && cocokBulan && cocokJenis && cocokKategori) {
                        jumlahTampil++;
                        if (item.jenis === 'masuk') filterMasuk += item.nominal;
                        else filterKeluar += item.nominal;

                        const badge = item.jenis === 'masuk'
                            ? '<span class="badge bg-success bg-opacity-10 text-success px-3 py-1 rounded-pill">Titip</span>'
                            : '<span class="badge bg-danger bg-opacity-10 text-danger px-3 py-1 rounded-pill">Ambil</span>';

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
                                    <button type="button" onclick="bukaModalEdit(${originalIndex})" class="btn btn-outline-warning btn-sm me-1"><i class="bi bi-pencil"></i></button>
                                    <button type="button" onclick="hapusTransaksi(${originalIndex})" class="btn btn-outline-danger btn-sm"><i class="bi bi-trash"></i></button>
                                </td>
                            </tr>
                        `;
                    }
                });

                if (jumlahTampil === 0) {
                    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">Tidak ada catatan titip atau ambil yang cocok.</td></tr>`;
                }
            }

            const jmlEl = document.getElementById('jumlah-data');
            const fMasukEl = document.getElementById('filter-masuk');
            const fKeluarEl = document.getElementById('filter-keluar');
            const fSelisihEl = document.getElementById('filter-selisih');

            if (jmlEl) jmlEl.innerText = `${jumlahTampil} catatan`;
            if (fMasukEl) fMasukEl.innerText = formatRupiah(filterMasuk);
            if (fKeluarEl) fKeluarEl.innerText = formatRupiah(filterKeluar);
            if (fSelisihEl) fSelisihEl.innerText = formatRupiah(filterMasuk - filterKeluar);
            updateLivePreview();
        };

        window.resetFilter = function() {
            const keywordEl = document.getElementById('filter-cari');
            const bulanEl = document.getElementById('filter-bulan');
            const jenisEl = document.getElementById('filter-jenis');
            const kategoriEl = document.getElementById('filter-kategori');

            if (keywordEl) keywordEl.value = '';
            if (bulanEl) bulanEl.value = '';
            if (jenisEl) jenisEl.value = 'semua';
            if (kategoriEl) kategoriEl.value = 'semua';
            renderData();
        };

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
            if (notif) {
                notif.innerHTML = `<div class="alert alert-success py-2 small rounded-3"><i class="bi bi-check-circle-fill me-1"></i> Catatan ${personName} tersimpan!</div>`;
                setTimeout(() => notif.innerHTML = '', 2500);
            }
        });

        window.bukaModalEdit = function(originalIndex) {
            const data = JSON.parse(localStorage.getItem(storageKey)) || [];
            const item = data[originalIndex];
            if (!item) return;

            document.getElementById('edit-index').value = originalIndex;
            document.getElementById('edit-tanggal').value = item.tanggal;
            document.getElementById('edit-kategori').value = item.kategori || (item.jenis === 'masuk' ? 'Titip' : 'Ambil');
            document.getElementById('edit-keterangan').value = item.keterangan;
            document.getElementById('edit-jenis').value = item.jenis;
            document.getElementById('edit-nominal').value = item.nominal;
            if (editModal) editModal.show();
        };

        const editForm = document.getElementById('edit-form');
        if (editForm) {
            editForm.addEventListener('submit', function(e) {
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
                    if (editModal) editModal.hide();
                    renderData();
                }
            });
        }

        window.hapusTransaksi = function(originalIndex) {
            if (confirm('Yakin ingin menghapus catatan ini?')) {
                const data = JSON.parse(localStorage.getItem(storageKey)) || [];
                data.splice(originalIndex, 1);
                localStorage.setItem(storageKey, JSON.stringify(data));
                renderData();
            }
        };

        window.hapusSemuaTransaksi = function() {
            if (confirm(`PERINGATAN: Semua catatan titip & ambil milik "${personName}" akan dihapus permanen. Lanjutkan?`)) {
                localStorage.removeItem(storageKey);
                renderData();
                alert(`Semua catatan milik "${personName}" telah dihapus.`);
            }
        };

        window.exportCSV = function() {
            const data = JSON.parse(localStorage.getItem(storageKey)) || [];
            if (data.length === 0) {
                alert('Belum ada data untuk diekspor.');
                return;
            }
            let csv = 'Tanggal,Kategori,Keterangan,Jenis,Nominal\n';
            data.forEach(row => {
                const kat = row.kategori || (row.jenis === 'masuk' ? 'Titip' : 'Ambil');
                const ketAman = `"${row.keterangan.replace(/"/g, '""')}"`;
                csv += `${row.tanggal},"${kat}",${ketAman},${row.jenis},${row.nominal}\n`;
            });
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `titip_ambil_${personName}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        };

        window.exportData = function() {
            const data = JSON.parse(localStorage.getItem(storageKey)) || [];
            if (data.length === 0) {
                alert('Belum ada data untuk di-backup.');
                return;
            }
            const payload = {
                aplikasi: 'DompetKu Titipan',
                nama_orang: personName,
                personId: activePerson.id,
                tanggal_backup: new Date().toISOString().slice(0, 10),
                transaksi: data
            };
            const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `backup_titip_ambil_${personName}_${payload.tanggal_backup}.json`;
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
                    if (confirm(`Pulihkan ${parsed.transaksi.length} catatan ke laci "${personName}"?`)) {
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

        const profilUsernameEl = document.getElementById('profil-username');
        const profilEmailEl = document.getElementById('profil-email');
        const profilPhoneEl = document.getElementById('profil-phone');
        if (profilUsernameEl) profilUsernameEl.innerText = personName;
        if (profilEmailEl) profilEmailEl.innerText = activePerson.note || '-';
        if (profilPhoneEl) profilPhoneEl.innerText = activePerson.id;

        window.logout = function() {
            showLoadingScreen('Kembali ke daftar orang...');
            localStorage.removeItem('activePersonId');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 200);
        };

        renderData();
    }
}

// ==========================================
// 3. MODE GELAP & PWA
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