#!/bin/bash
set -e

echo "=========================================="
echo "Generic Quiz App Setup"
echo "=========================================="
echo ""

# Prompt for site title
read -p "Enter site title (e.g., 'AZ-104 Quiz'): " SITE_TITLE
if [ -z "$SITE_TITLE" ]; then
    SITE_TITLE="Quiz App"
fi

# Prompt for domain
read -p "Enter domain name (e.g., 'quiz.awsoulutions.bid'): " DOMAIN
if [ -z "$DOMAIN" ]; then
    echo "Error: Domain name is required"
    exit 1
fi

# Create config.json
cat > config.json << EOF
{
  "site_title": "$SITE_TITLE",
  "site_description": "Interactive quiz application"
}
EOF

echo "✓ Created config.json"

# Create nginx config
cat > nginx/site.conf << EOF
server {
    listen 80;
    server_name $DOMAIN;

    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl;
    server_name $DOMAIN;

    ssl_certificate /etc/nginx/certs/cert.pem;
    ssl_certificate_key /etc/nginx/certs/cert.key;

    location / {
        proxy_pass http://flask:5000;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
EOF

echo "✓ Created nginx/site.conf for $DOMAIN"

# Create certs directory
mkdir -p nginx/certs
echo "✓ Created nginx/certs directory"

echo ""
echo "=========================================="
echo "Next Steps:"
echo "=========================================="
echo ""
echo "1. Add your questions to questions.json"
echo "   Format: JSON array of objects with:"
echo "   - id (number)"
echo "   - topic (string)"
echo "   - question (string)"
echo "   - options (object with A, B, C, D keys)"
echo "   - answer (string: 'A', 'B', 'C', or 'D')"
echo "   - explanation (string)"
echo ""
echo "2. Create Cloudflare Origin Certificate:"
echo "   - Go to Cloudflare dashboard → SSL/TLS → Origin Server"
echo "   - Click 'Create Certificate'"
echo "   - Download the .pem and .key files"
echo "   - Save as: nginx/certs/cert.pem and nginx/certs/cert.key"
echo ""
echo "3. Add DNS record in Cloudflare:"
echo "   - Type: A"
echo "   - Name: $(echo $DOMAIN | cut -d'.' -f1)"
echo "   - IPv4: $(curl -s ifconfig.me)"
echo "   - Proxy: ON (orange cloud)"
echo ""
echo "4. Set SSL/TLS mode to 'Full' in Cloudflare"
echo ""
echo "5. Deploy:"
echo "   docker compose up -d --build"
echo ""
echo "Site will be live at: https://$DOMAIN"
echo ""
