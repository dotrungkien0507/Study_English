export const ApiService = {
    async request(url, method = 'GET', body = null) {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' },
        };
        if (body) options.body = JSON.stringify(body);
        const res = await fetch(url, options);
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Lỗi hệ thống');
        }
        return res.json();
    },
    fetchData(username) { return this.request(`/api/data?username=${username}`); },
    login(credentials) { return this.request('/api/login', 'POST', credentials); },
    register(data) { return this.request('/api/register', 'POST', data); },
    addWord(data) { return this.request('/api/add_word', 'POST', data); },
    deleteWord(data) { return this.request('/api/delete_word', 'POST', data); },
    editWord(data) { return this.request('/api/edit_word', 'POST', data); },
    changePassword(data) { return this.request('/api/change_password', 'POST', data); },
    changeAvatar(data) { return this.request('/api/change_avatar', 'POST', data); },
    analyzeImage(data) { return this.request('/api/analyze_image', 'POST', data); },
    renameCategory(data) { return this.request('/api/rename_category', 'POST', data); }
};