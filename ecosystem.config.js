module.exports = {
  apps: [
    {
      name: 'evolve-hr',
      script: './server/index.js',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      
      // Error & output logs
      error_file: 'logs/error.log',
      out_file: 'logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      
      // Process management
      max_memory_restart: '500M',
      min_uptime: '10s',
      max_restarts: 10,
      autorestart: true,
      watch: ['server'],
      ignore_watch: ['node_modules', 'logs', 'public'],
      
      // Graceful shutdown
      listen_timeout: 3000,
      kill_timeout: 5000,
      
      // Monitoring
      monitor_delay: 500,
      
      // Environment variables
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        HUBSPOT_PRIVATE_APP_TOKEN: process.env.HUBSPOT_PRIVATE_APP_TOKEN,
        JWT_SECRET: process.env.JWT_SECRET,
        SESSION_SECRET: process.env.SESSION_SECRET
      }
    }
  ],

  deploy: {
    production: {
      user: 'app',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:yourusername/evolve-hr.git',
      path: '/var/www/evolve-hr',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-deploy-local': 'echo "Deploying to production"'
    }
  }
};
