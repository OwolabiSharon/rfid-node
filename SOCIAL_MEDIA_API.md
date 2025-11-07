# Social Media API Documentation

This document describes the social media posting endpoints for Facebook and Instagram using stored OAuth access tokens.

## Prerequisites

1. **Facebook App Setup**: You need a Facebook App with Instagram Basic Display and Instagram Content Publishing permissions
2. **OAuth Authentication**: Users must authenticate through Facebook OAuth to get access tokens
3. **Instagram Business Account**: The Instagram account must be connected to a Facebook Page

## Authentication Flow

### 1. Get Facebook OAuth URL
```
GET /api/social-media/facebook-auth-url
```
Returns the Facebook OAuth URL for users to authenticate.

### 2. Handle OAuth Callback
```
POST /api/social-media/facebook-auth-callback?code={auth_code}
```
Exchanges the authorization code for an access token and stores it in the database.

## Facebook Endpoints

### Get Facebook Profile
```
GET /api/social-media/facebook-profile
```
Returns the authenticated user's Facebook profile information.

### Get Facebook Pages
```
GET /api/social-media/facebook-pages
```
Returns all Facebook pages that the user can post to.

### Post to Facebook
```
POST /api/social-media/facebook-post
Content-Type: application/json

{
  "text": "Your post message here",
  "pageId": "optional_page_id", // If not provided, posts to user's feed
  "imageUrl": "https://example.com/image.jpg", // Optional
  "link": "https://example.com" // Optional
}
```

**Response:**
```json
{
  "title": "Post Successful",
  "code": 200,
  "data": {
    "id": "post_id"
  }
}
```

## Instagram Endpoints

### Get Instagram Accounts
```
GET /api/social-media/instagram-accounts
```
Returns Instagram Business Accounts connected to the user's Facebook Pages.

**Response:**
```json
{
  "title": "Instagram Accounts",
  "code": 200,
  "data": {
    "data": [
      {
        "id": "page_id",
        "name": "Page Name",
        "access_token": "page_access_token",
        "instagram_business_account": {
          "id": "instagram_account_id",
          "username": "instagram_username",
          "name": "Instagram Display Name"
        }
      }
    ]
  }
}
```

### Post to Instagram
```
POST /api/social-media/instagram-post
Content-Type: application/json

{
  "caption": "Your Instagram post caption",
  "imageUrl": "https://example.com/image.jpg",
  "instagramAccountId": "optional_instagram_account_id", // If not provided, uses first available
  "pageId": "optional_facebook_page_id" // If not provided, finds first page with Instagram
}
```

**Response:**
```json
{
  "title": "Instagram Post Successful",
  "code": 200,
  "data": {
    "id": "media_id"
  }
}
```

## Important Notes

### Instagram Requirements
- **Image URL**: Must be publicly accessible (no localhost or private URLs)
- **Image Format**: Instagram supports JPG and PNG formats
- **Image Size**: Recommended minimum 320x320 pixels
- **Business Account**: Only Instagram Business Accounts can post via API

### Facebook Requirements
- **Page Access**: Users need `pages_manage_posts` permission
- **Page Token**: For posting to pages, use the page access token, not user token

### Error Handling
All endpoints return standardized error responses:
```json
{
  "title": "Error Title",
  "code": 400,
  "message": "Detailed error message"
}
```

## Example Usage Flow

1. **Authenticate User**: Use Facebook OAuth to get access token
2. **Get Available Pages**: Fetch Facebook pages and Instagram accounts
3. **Post Content**: Use the appropriate endpoint to post to Facebook or Instagram

## Testing

### Test Facebook Post
```bash
curl -X POST http://localhost:3000/api/social-media/facebook-post \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Hello from the API!",
    "link": "https://example.com"
  }'
```

### Test Instagram Post
```bash
curl -X POST http://localhost:3000/api/social-media/instagram-post \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "caption": "Amazing photo! 📸",
    "imageUrl": "https://picsum.photos/1080/1080"
  }'
```

## Troubleshooting

### Common Issues

1. **"No Instagram Account" Error**
   - Ensure Instagram account is connected to Facebook Page
   - Verify Instagram account is a Business Account
   - Check OAuth scopes include `instagram_basic` and `instagram_content_publish`

2. **"Page Not Found" Error**
   - Verify user has access to the specified Facebook page
   - Check page permissions and access tokens

3. **"Image URL Invalid" Error**
   - Ensure image URL is publicly accessible
   - Verify image format is supported (JPG/PNG)
   - Check image dimensions meet minimum requirements

### Debug Endpoints
Use these endpoints to debug OAuth and account connections:
- `GET /api/social-media/facebook-profile` - Check user authentication
- `GET /api/social-media/facebook-pages` - Verify page access
- `GET /api/social-media/instagram-accounts` - Check Instagram connections
