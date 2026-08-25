# Production Deployment Guide

This guide covers deploying **SSPatch Pro** to production environments, including **Hostinger (VPS & hPanel Web Apps)**, standard **Docker**, and **Linux/Ubuntu servers**.

---

## 🚀 Option 1: Deploy on Hostinger VPS (Recommended & Most Reliable)

Hostinger VPS provides full root access, Docker support, automated SSL, and dedicated resources for hosting full-stack Node.js + Express API services.

### Method A: Hostinger VPS with Docker & Docker Compose (Fastest)

1. **Access your Hostinger VPS**:
   Connect to your VPS via SSH (credentials are found in your Hostinger hPanel dashboard under **VPS Management**):
   ```bash
   ssh root@your_server_ip
   ```

2. **Install Docker & Git** (if not already installed on Ubuntu/Debian):
   ```bash
   apt update && apt upgrade -y
   apt install -y git docker.io docker-compose
   systemctl enable docker
   systemctl start docker
   ```

3. **Export or Clone the Project**:
   ```bash
   git clone <your-repository-url> /opt/sspatch-pro
   cd /opt/sspatch-pro
   ```

4. **Configure Production Environment**:
   ```bash
   cp .env.example .env
   nano .env
   ```
   Set your production values:
   - `NODE_ENV="production"`
   - `JWT_SECRET="<generate-random-32-character-secret>"`
   - `ADMIN_SECRET="<your-secure-admin-password>"`
   - `API_BASE_URL="https://license.yourdomain.com/api/v1"`

5. **Build and Launch with Docker**:
   ```bash
   docker-compose up -d --build
   ```

6. **Configure Nginx Reverse Proxy with Free SSL (Certbot)**:
   Install Nginx and Certbot on the host:
   ```bash
   apt install -y nginx certbot python3-certbot-nginx
   ```
   Create `/etc/nginx/sites-available/sspatch.conf`:
   ```nginx
   server {
       server_name license.yourdomain.com;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```
   Enable the site and obtain SSL:
   ```bash
   ln -s /etc/nginx/sites-available/sspatch.conf /etc/nginx/sites-enabled/
   nginx -t
   systemctl restart nginx
   certbot --nginx -d license.yourdomain.com
   ```

---

### Method B: Hostinger VPS with Node.js & PM2

1. **Install Node.js 22 LTS**:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
   apt install -y nodejs
   npm install -g pm2
   ```

2. **Deploy Code & Install Dependencies**:
   ```bash
   cd /var/www/sspatch-pro
   npm ci
   npm run build
   ```

3. **Start with PM2 Process Manager**:
   ```bash
   pm2 start "node dist/server.cjs" --name "sspatch-pro" --env NODE_ENV=production
   pm2 save
   pm2 startup
   ```

---

## 🌐 Option 2: Deploy on Hostinger Web App / Cloud Hosting (hPanel Node.js Manager)

If you are using Hostinger Cloud Hosting or Business Web Hosting with the **Node.js Web App** feature in hPanel:

1. **Log in to Hostinger hPanel**:
   Navigate to **Websites** -> Select your website -> Go to **Node.js** under Advanced / Application settings.

2. **Create New Node.js Application**:
   - **Node.js Version**: Select `v20.x` or `v22.x`.
   - **Application Mode**: `Production`.
   - **Application Root**: `sspatch` (or your domain's subfolder).
   - **Application Startup File**: `dist/server.cjs`.
   - **Application URL**: `https://yourdomain.com`.

3. **Upload the Code**:
   - Export your project as a `.zip` file (via AI Studio settings menu -> **Export to ZIP** or Git).
   - In Hostinger hPanel, go to **File Manager** -> navigate to the application folder.
   - Upload and extract the zip file.

4. **Install Dependencies & Build**:
   - In hPanel's **Node.js section**, click on **NPM Install**.
   - Or open **SSH / Terminal** in hPanel and run:
     ```bash
     npm ci
     npm run build
     ```

5. **Set Environment Variables**:
   In the hPanel Node.js configuration, add:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = `<your-random-jwt-key>`
   - `ADMIN_SECRET` = `<your-admin-password>`
   - `API_BASE_URL` = `https://yourdomain.com/api/v1`

6. **Start Application**:
   Click **Restart Application** in hPanel. Visit `https://yourdomain.com` to verify your live dashboard and `https://yourdomain.com/api/health` for API confirmation.

---

## 📋 Environment Variables Reference

| Variable | Description | Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Web server listening port (default: 3000) | `3000` |
| `JWT_SECRET` | 32+ character HMAC key for signing console tokens | `8a3f91c9e8d3...` |
| `ADMIN_SECRET` | Secret token for admin API authentication | `admin-master-sspatch-2026` |
| `API_BASE_URL` | Public base URL grandMA3 consoles connect to | `https://license.yourdomain.com/api/v1` |
| `DATABASE_URL` | PostgreSQL connection string (optional, has in-memory fallback) | `postgresql://user:pass@host:5432/db` |
| `PLUGIN_PRODUCT_ID`| Product identifier | `SSPATCH_PRO` |

