document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('pengaduan-list-container');
    const apiUrl = 'http://127.0.0.1:8000/api/pengaduan/';

    const token = localStorage.getItem('authToken');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function statusBadge(status) {
        const map = {
            baru: 'secondary',
            diproses: 'warning',
            selesai: 'success'
        };
        return `<span class="badge bg-${map[status] || 'secondary'}">${status}</span>`;
    }

    function renderCard(item, index) {
        const card = document.createElement('div');
        card.className = 'card mb-3 shadow-sm';
        card.innerHTML = `
            <div class="card-body">
                <div class="d-flex justify-content-between">
                    <h5>${escapeHtml(item.judul || '-')}</h5>
                    ${statusBadge(item.status)}
                </div>
                <p class="mt-2">${escapeHtml(item.isi || '')}</p>
                <div class="mt-3 d-flex gap-2">
                    <button class="btn btn-sm btn-outline-primary btn-edit">Edit</button>
                    <button class="btn btn-sm btn-outline-danger btn-delete">Hapus</button>
                </div>
            </div>
        `;
        card.dataset.index = index;
        card.dataset.id = item.id;
        return card;
    }

    function showAlert(type, msg) {
        container.innerHTML = `<div class="alert alert-${type}">${escapeHtml(msg)}</div>`;
    }

    async function loadPengaduan() {
        container.innerHTML = `
            <div class="d-flex justify-content-center my-5">
                <div class="spinner-border"></div>
            </div>
        `;
        try {
            const resp = await fetch(apiUrl, {
                headers: { 'Authorization': 'Token ' + token }
            });
            if (!resp.ok) throw new Error(resp.status);

            const data = await resp.json();
            const list = Array.isArray(data) ? data : data.results;

            if (!list || list.length === 0) {
                showAlert('info', 'Belum ada pengaduan.');
                return;
            }

            container.innerHTML = '';
            list.forEach((item, idx) => {
                container.appendChild(renderCard(item, idx));
            });
            attachHandlers(list);
        } catch (e) {
            showAlert('danger', 'Gagal memuat pengaduan.');
            console.error(e);
        }
    }

    const pengaduanModal = new bootstrap.Modal(document.getElementById('pengaduanModal'));
    const deleteModal = new bootstrap.Modal(document.getElementById('deleteModal'));

    function attachHandlers(list) {
        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.onclick = e => {
                const card = e.target.closest('.card');
                const data = list[card.dataset.index];
                document.getElementById('pengaduan-id').value = data.id;
                document.getElementById('pengaduan-judul').value = data.judul;
                document.getElementById('pengaduan-isi').value = data.isi;
                document.getElementById('pengaduan-status').value = data.status;
                pengaduanModal.show();
            };
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.onclick = e => {
                document.getElementById('confirm-delete-btn').dataset.id =
                    e.target.closest('.card').dataset.id;
                deleteModal.show();
            };
        });
    }

    document.getElementById('add-pengaduan-btn').onclick = () => {
        document.getElementById('pengaduan-id').value = '';
        document.getElementById('pengaduan-judul').value = '';
        document.getElementById('pengaduan-isi').value = '';
        document.getElementById('pengaduan-status').value = 'baru';
        pengaduanModal.show();
    };

    document.getElementById('pengaduan-save-btn').onclick = async () => {
        const id = document.getElementById('pengaduan-id').value;
        const payload = {
            judul: document.getElementById('pengaduan-judul').value,
            isi: document.getElementById('pengaduan-isi').value,
            status: document.getElementById('pengaduan-status').value
        };

        const url = id ? apiUrl + id + '/' : apiUrl;
        const method = id ? 'PUT' : 'POST';

        const resp = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Token ' + token
            },
            body: JSON.stringify(payload)
        });

        if (!resp.ok) {
            alert('Gagal menyimpan pengaduan');
            return;
        }

        pengaduanModal.hide();
        loadPengaduan();
    };

    document.getElementById('confirm-delete-btn').onclick = async e => {
        const id = e.target.dataset.id;
        await fetch(apiUrl + id + '/', {
            method: 'DELETE',
            headers: { 'Authorization': 'Token ' + token }
        });
        deleteModal.hide();
        loadPengaduan();
    };

    loadPengaduan();
});
