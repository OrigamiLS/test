const API_BASE_URL = '/api/v1';

class BlogAPI {
  static async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = localStorage.getItem('token');
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
      },
      ...options
    };
    
    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }
    
    try {
      const response = await Utils.fetchWithTimeout(url, config, 15000);
      
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        throw new Error('登录已过期，请重新登录');
      }
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.detail || '请求失败');
      }
      
      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  static async login(username, password) {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);
    
    const response = await Utils.fetchWithTimeout(
      `${API_BASE_URL}/auth/login`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: formData
      },
      10000
    );
    
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || '登录失败');
    }
    
    localStorage.setItem('token', data.access_token);
    return data;
  }

  static async register(username, email, password) {
    if (password.length < 6) {
      throw new Error('密码长度至少为6位');
    }
    return this.request('/auth/register', {
      method: 'POST',
      body: { username, email, password }
    });
  }

  static logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  }

  static isAuthenticated() {
    return !!localStorage.getItem('token');
  }

  static async getPosts(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/posts/?${queryString}`);
  }

  static async getPost(id) {
    return this.request(`/posts/${id}`);
  }

  static async getPostBySlug(slug) {
    return this.request(`/posts/slug/${slug}`);
  }

  static async createPost(postData) {
    return this.request('/posts/', {
      method: 'POST',
      body: postData
    });
  }

  static async updatePost(id, postData) {
    return this.request(`/posts/${id}`, {
      method: 'PUT',
      body: postData
    });
  }

  static async deletePost(id) {
    return this.request(`/posts/${id}`, {
      method: 'DELETE'
    });
  }

  static async getCategories() {
    return this.request('/categories/');
  }

  static async createCategory(categoryData) {
    return this.request('/categories/', {
      method: 'POST',
      body: categoryData
    });
  }

  static async getTags() {
    return this.request('/tags/');
  }

  static async createTag(tagData) {
    return this.request('/tags/', {
      method: 'POST',
      body: tagData
    });
  }
}
