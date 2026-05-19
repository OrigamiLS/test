const App = {
  init() {
    this.setupNavigation();
    this.setupAuth();
    this.loadPage();
  },

  setupNavigation() {
    const nav = document.getElementById('nav');
    if (!nav) return;

    const isAuth = BlogAPI.isAuthenticated();
    
    nav.innerHTML = `
      <a href="/" class="nav-link" data-link>首页</a>
      ${isAuth ? `
        <a href="/admin" class="nav-link" data-link>管理</a>
        <a href="/editor" class="nav-link" data-link>写文章</a>
        <span class="nav-link" onclick="BlogAPI.logout()">退出</span>
      ` : `
        <a href="/login" class="nav-link" data-link>登录</a>
      `}
    `;

    document.querySelectorAll('[data-link]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const href = link.getAttribute('href');
        this.navigate(href);
      });
    });
  },

  setupAuth() {
    // Check auth status on page load
    const protectedRoutes = ['/admin', '/editor'];
    const currentPath = window.location.pathname;
    
    if (protectedRoutes.includes(currentPath) && !BlogAPI.isAuthenticated()) {
      this.navigate('/login');
      return;
    }
  },

  navigate(path) {
    window.history.pushState({}, '', path);
    this.loadPage();
    this.setupNavigation();
  },

  loadPage() {
    const path = window.location.pathname;
    const main = document.getElementById('main');
    
    if (!main) return;

    switch (path) {
      case '/':
        this.renderHome(main);
        break;
      case '/post':
        this.renderPost(main);
        break;
      case '/login':
        this.renderLogin(main);
        break;
      case '/admin':
        this.renderAdmin(main);
        break;
      case '/editor':
        this.renderEditor(main);
        break;
      default:
        if (path.startsWith('/post/')) {
          this.renderPostDetail(main, path.split('/post/')[1]);
        } else {
          main.innerHTML = '<div class="container"><h1>404 - 页面未找到</h1></div>';
        }
    }
  },

  async renderHome(container) {
    container.innerHTML = `
      <section class="hero">
        <div class="container">
          <h1 class="hero-title">我的博客</h1>
          <p class="hero-subtitle">记录生活，分享技术，探索世界</p>
        </div>
      </section>
      <section class="posts-section">
        <div class="container">
          <div id="posts-list" class="posts-grid">
            <div class="loading"><div class="spinner"></div></div>
          </div>
        </div>
      </section>
    `;

    try {
      const posts = await BlogAPI.getPosts({ limit: 20 });
      const postsList = document.getElementById('posts-list');
      
      if (posts.length === 0) {
        postsList.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">📝</div>
            <h3>还没有文章</h3>
            <p>开始创作你的第一篇文章吧</p>
          </div>
        `;
        return;
      }

      postsList.innerHTML = posts.map(post => `
        <article class="post-card" onclick="App.navigate('/post/${Utils.escapeHtml(post.slug)}')">
          <div class="post-meta">
            <span>${Utils.formatDate(post.created_at)}</span>
            ${post.category ? `<span class="post-category">${Utils.escapeHtml(post.category.name)}</span>` : ''}
          </div>
          <h2 class="post-title">${Utils.escapeHtml(post.title)}</h2>
          <p class="post-summary">${Utils.escapeHtml(post.summary) || '暂无摘要'}</p>
          <div class="post-footer">
            <div class="post-tags">
              ${post.tags ? post.tags.map(tag => `<span class="post-tag">${Utils.escapeHtml(tag.name)}</span>`).join('') : ''}
            </div>
            <span class="read-more">阅读更多 →</span>
          </div>
        </article>
      `).join('');
    } catch (error) {
      document.getElementById('posts-list').innerHTML = `
        <div class="empty-state">
          <h3>加载失败</h3>
          <p>${error.message}</p>
        </div>
      `;
    }
  },

  async renderPostDetail(container, slug) {
    container.innerHTML = `
      <div class="container">
        <div class="loading"><div class="spinner"></div></div>
      </div>
    `;

    try {
      const post = await BlogAPI.getPostBySlug(slug);
      
      container.innerHTML = `
        <article class="post-detail">
          <div class="container">
            <header class="post-header">
              <h1 class="post-detail-title">${Utils.escapeHtml(post.title)}</h1>
              <div class="post-detail-meta">
                <span>${Utils.formatDate(post.created_at)}</span>
                <span>阅读 ${post.view_count} 次</span>
                ${post.category ? `<span class="post-category">${Utils.escapeHtml(post.category.name)}</span>` : ''}
              </div>
            </header>
            <div class="post-content markdown-body">
              ${this.markdownToHtml(post.content)}
            </div>
          </div>
        </article>
      `;
    } catch (error) {
      container.innerHTML = `
        <div class="container">
          <div class="empty-state">
            <h3>文章加载失败</h3>
            <p>${error.message}</p>
            <a href="/" class="btn btn-primary" style="margin-top: 1rem;">返回首页</a>
          </div>
        </div>
      `;
    }
  },

  renderLogin(container) {
    container.innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <h1 class="auth-title">欢迎回来</h1>
          <p class="auth-subtitle">登录以管理你的博客</p>
          <form id="login-form">
            <div class="form-group">
              <label class="form-label">用户名</label>
              <input type="text" class="form-input" name="username" required placeholder="请输入用户名">
            </div>
            <div class="form-group">
              <label class="form-label">密码</label>
              <input type="password" class="form-input" name="password" required placeholder="请输入密码">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;">登录</button>
          </form>
          <div class="auth-footer">
            还没有账号？<a href="#" onclick="App.showRegister(); return false;">立即注册</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      
      try {
        await BlogAPI.login(formData.get('username'), formData.get('password'));
        Toast.success('登录成功！');
        this.navigate('/admin');
      } catch (error) {
        Toast.error(error.message);
      }
    });
  },

  showRegister() {
    const main = document.getElementById('main');
    main.innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <h1 class="auth-title">创建账号</h1>
          <p class="auth-subtitle">开始你的博客之旅</p>
          <form id="register-form">
            <div class="form-group">
              <label class="form-label">用户名</label>
              <input type="text" class="form-input" name="username" required placeholder="请输入用户名">
            </div>
            <div class="form-group">
              <label class="form-label">邮箱</label>
              <input type="email" class="form-input" name="email" required placeholder="请输入邮箱">
            </div>
            <div class="form-group">
              <label class="form-label">密码</label>
              <input type="password" class="form-input" name="password" required placeholder="请输入密码">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;">注册</button>
          </form>
          <div class="auth-footer">
            已有账号？<a href="/login" data-link>立即登录</a>
          </div>
        </div>
      </div>
    `;

    document.querySelector('[data-link]').addEventListener('click', (e) => {
      e.preventDefault();
      this.navigate('/login');
    });

    document.getElementById('register-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      
      try {
        await BlogAPI.register(
          formData.get('username'),
          formData.get('email'),
          formData.get('password')
        );
        Toast.success('注册成功！请登录');
        this.navigate('/login');
      } catch (error) {
        Toast.error(error.message);
      }
    });
  },

  async renderAdmin(container) {
    container.innerHTML = `
      <div class="container" style="padding: 2rem 0;">
        <div class="admin-header">
          <h1 class="admin-title">文章管理</h1>
          <a href="/editor" class="btn btn-primary" data-link>+ 写文章</a>
        </div>
        <div id="admin-posts-list">
          <div class="loading"><div class="spinner"></div></div>
        </div>
      </div>
    `;

    document.querySelector('[data-link]').addEventListener('click', (e) => {
      e.preventDefault();
      this.navigate('/editor');
    });

    try {
      const posts = await BlogAPI.getPosts({ limit: 100 });
      const list = document.getElementById('admin-posts-list');
      
      if (posts.length === 0) {
        list.innerHTML = `
          <div class="empty-state">
            <h3>还没有文章</h3>
            <p>点击右上角按钮开始创作</p>
          </div>
        `;
        return;
      }

      list.innerHTML = `
        <div class="posts-grid">
          ${posts.map(post => `
            <article class="post-card">
              <div class="post-meta">
                <span>${Utils.formatDate(post.created_at)}</span>
                <span class="post-category">${post.is_published ? '已发布' : '草稿'}</span>
              </div>
              <h3 class="post-title">${Utils.escapeHtml(post.title)}</h3>
              <p class="post-summary">${Utils.escapeHtml(post.summary) || '暂无摘要'}</p>
              <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                <button class="btn btn-secondary" onclick="App.editPost(${post.id})">编辑</button>
                <button class="btn btn-secondary" style="color: #EF4444;" onclick="App.deletePost(${post.id})">删除</button>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } catch (error) {
      document.getElementById('admin-posts-list').innerHTML = `
        <div class="empty-state">
          <h3>加载失败</h3>
          <p>${error.message}</p>
        </div>
      `;
    }
  },

  renderEditor(container, postId = null) {
    const isEdit = !!postId;
    
    container.innerHTML = `
      <div class="container" style="padding: 2rem 0; max-width: 900px;">
        <h1 class="admin-title" style="margin-bottom: 2rem;">${isEdit ? '编辑文章' : '写文章'}</h1>
        <form id="editor-form">
          <div class="form-group">
            <label class="form-label">标题</label>
            <input type="text" class="form-input" name="title" required placeholder="请输入文章标题">
          </div>
          <div class="form-group">
            <label class="form-label">Slug (URL 标识)</label>
            <input type="text" class="form-input" name="slug" required placeholder="例如：my-first-post">
          </div>
          <div class="form-group">
            <label class="form-label">摘要</label>
            <input type="text" class="form-input" name="summary" placeholder="简短描述文章内容">
          </div>
          <div class="form-group">
            <label class="form-label">内容 (支持 Markdown)</label>
            <textarea class="form-input form-textarea" name="content" required placeholder="开始写作..."></textarea>
          </div>
          <div style="display: flex; gap: 1rem; align-items: center;">
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
              <input type="checkbox" name="is_published" value="true">
              <span>立即发布</span>
            </label>
          </div>
          <div style="margin-top: 2rem; display: flex; gap: 1rem;">
            <button type="submit" class="btn btn-primary">${isEdit ? '保存修改' : '发布文章'}</button>
            <button type="button" class="btn btn-secondary" onclick="App.navigate('/admin')">取消</button>
          </div>
        </form>
      </div>
    `;

    if (isEdit) {
      this.loadPostForEdit(postId);
    }

    document.getElementById('editor-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const data = {
        title: formData.get('title'),
        slug: formData.get('slug'),
        summary: formData.get('summary'),
        content: formData.get('content'),
        is_published: formData.get('is_published') === 'true',
        tag_ids: []
      };

      try {
        if (isEdit) {
          await BlogAPI.updatePost(postId, data);
          Toast.success('文章已更新！');
        } else {
          await BlogAPI.createPost(data);
          Toast.success('文章已发布！');
        }
        this.navigate('/admin');
      } catch (error) {
        Toast.error(error.message);
      }
    });
  },

  async loadPostForEdit(postId) {
    try {
      const post = await BlogAPI.getPost(postId);
      const form = document.getElementById('editor-form');
      form.querySelector('[name="title"]').value = post.title;
      form.querySelector('[name="slug"]').value = post.slug;
      form.querySelector('[name="summary"]').value = post.summary || '';
      form.querySelector('[name="content"]').value = post.content;
      form.querySelector('[name="is_published"]').checked = post.is_published;
    } catch (error) {
      Toast.error('加载文章失败：' + error.message);
    }
  },

  async editPost(postId) {
    this.navigate('/editor');
    setTimeout(() => this.renderEditor(document.getElementById('main'), postId), 100);
  },

  async deletePost(postId) {
    if (!confirm('确定要删除这篇文章吗？此操作不可恢复。')) return;
    
    try {
      await BlogAPI.deletePost(postId);
      Toast.success('文章已删除');
      this.renderAdmin(document.getElementById('main'));
    } catch (error) {
      Toast.error(error.message);
    }
  },

  markdownToHtml(markdown) {
    if (!markdown) return '';
    
    let html = markdown
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em>$1</em>')
      .replace(/`([^`]+)`/gim, '<code>$1</code>')
      .replace(/```([\s\S]*?)```/gim, '<pre><code>$1</code></pre>')
      .replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>')
      .replace(/^\- (.*$)/gim, '<ul><li>$1</li></ul>')
      .replace(/^\d+\. (.*$)/gim, '<ol><li>$1</li></ol>');
    
    // Escape HTML in the remaining text, then handle links
    const parts = html.split(/(<[^>]+>)/g);
    html = parts.map(part => {
      if (part.startsWith('<')) return part;
      return Utils.escapeHtml(part)
        .replace(/\[([^\]]+)\]\(([^)]+)\)/gim, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    }).join('');
    
    return html.replace(/\n/gim, '<br>');
  }
};

// Toast Notification
const Toast = {
  container: null,
  
  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },
  
  show(message, type = 'info') {
    this.init();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    this.container.appendChild(toast);
    
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },
  
  success(message) {
    this.show(message, 'success');
  },
  
  error(message) {
    this.show(message, 'error');
  }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

// Handle browser back/forward
window.addEventListener('popstate', () => {
  App.loadPage();
  App.setupNavigation();
});
