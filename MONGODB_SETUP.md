# MongoDB Atlas Setup Guide 🗄️

Follow these step-by-step instructions to set up MongoDB Atlas for your WhatsApp Clone application.

## Step 1: Create MongoDB Atlas Account

1. Go to **https://www.mongodb.com/cloud/atlas**
2. Click **"Try Free"** or **"Sign Up"**
3. Choose your sign-up method:
   - Sign up with Google
   - Sign up with Email
4. Complete the registration process

## Step 2: Create a New Cluster

1. After logging in, you'll see the **"Create"** button
2. Click **"Create"** to start building a database
3. Choose deployment option:
   - Select **"M0 Free"** (Free tier - perfect for development)
   - Or choose a paid tier for production

4. **Configure Cluster Settings:**
   - **Cloud Provider:** Choose AWS, Google Cloud, or Azure (AWS recommended)
   - **Region:** Select the region closest to your users (e.g., us-east-1)
   - **Cluster Name:** Leave as "Cluster0" or choose a custom name
   - **MongoDB Version:** Use the latest version (default)

5. Click **"Create Deployment"** button

⏱️ Wait 3-5 minutes for cluster creation to complete.

## Step 3: Set Up Database Access (Create User)

1. On the left sidebar, click **"Database Access"** under SECURITY
2. Click **"Add New Database User"** button
3. **Authentication Method:** Choose "Password"
4. Create credentials:
   ```
   Username: admin
   Password: [Click "Autogenerate Secure Password" or create your own]
   ```
   **⚠️ IMPORTANT:** Copy and save this password - you'll need it later!

5. **Database User Privileges:** 
   - Select **"Read and write to any database"** (recommended for development)
   - Or choose **"Built-in Role"** → **"Atlas admin"**

6. Click **"Add User"**

## Step 4: Set Up Network Access (Whitelist IP)

1. On the left sidebar, click **"Network Access"** under SECURITY
2. Click **"Add IP Address"** button
3. Choose one option:

   **Option A: Allow from Anywhere** (Easier for development)
   - Click **"Allow Access from Anywhere"**
   - IP Address will be set to `0.0.0.0/0`
   - Click **"Confirm"**

   **Option B: Add Your Current IP** (More secure)
   - Click **"Add Current IP Address"**
   - Your IP will be automatically detected
   - Click **"Confirm"**

   **Option C: Add Specific IP**
   - Enter IP Address manually
   - Click **"Confirm"**

⏱️ Wait 1-2 minutes for the IP to be whitelisted.

## Step 5: Get Your Connection String

1. Go back to **"Database"** (click "Database" in left sidebar)
2. Find your cluster (Cluster0)
3. Click the **"Connect"** button
4. Choose **"Drivers"** (Connect your application)
5. **Configuration:**
   - Driver: **Node.js**
   - Version: **5.5 or later** (or latest)

6. **Copy the connection string** - it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

## Step 6: Update Your .env File

1. In your project, create a `.env` file (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

2. Open the `.env` file and update `MONGODB_URI`:

   **Replace these placeholders:**
   - `<username>` → Your database username (from Step 3)
   - `<password>` → Your database password (from Step 3)
   - `xxxxx` → Your actual cluster ID (from connection string)

   **Example:**
   ```env
   # Before:
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/whatsapp-clone?retryWrites=true&w=majority

   # After:
   MONGODB_URI=mongodb+srv://admin:MySecurePass123@cluster0.abc123.mongodb.net/whatsapp-clone?retryWrites=true&w=majority
   ```

3. **Add database name** to the connection string:
   - Insert `/whatsapp-clone` before the `?` character
   - This creates a database named "whatsapp-clone"

4. Also update your JWT secret:
   ```env
   JWT_SECRET=your_super_secret_random_string_here_change_this
   ```

5. **Save the file**

## Step 7: Test the Connection

1. Make sure you've installed dependencies:
   ```bash
   npm install
   ```

2. Start your server:
   ```bash
   npm start
   ```

3. Look for this message in the console:
   ```
   ✅ Connected to MongoDB Atlas
   🚀 Server running on port 3000
   ```

4. If you see **errors**, check:
   - Username and password are correct
   - No special characters need encoding in password
   - IP address is whitelisted
   - Internet connection is active

## Step 8: Verify Database Creation

1. Go back to **MongoDB Atlas Dashboard**
2. Click **"Browse Collections"** on your cluster
3. You should see the **"whatsapp-clone"** database
4. Inside it, collections will appear as you use the app:
   - `users` - User accounts
   - `chats` - Chat conversations
   - `messages` - Chat messages

## Troubleshooting 🔧

### Error: "Authentication failed"
- Double-check username and password
- Ensure no extra spaces in credentials
- Try recreating the database user

### Error: "Connection timeout"
- Check if your IP is whitelisted
- Try "Allow from Anywhere" (0.0.0.0/0)
- Check your firewall settings

### Error: "Invalid connection string"
- Verify the connection string format
- Ensure you replaced ALL placeholders
- Check for special characters in password

### Special Characters in Password
If your password has special characters, you need to URL-encode them:
```
@ → %40
: → %3A
/ → %2F
? → %3F
# → %23
[ → %5B
] → %5D
```

**Example:**
```
Password: MyPass@123
Encoded:  MyPass%40123
```

## Security Best Practices 🔒

1. **Never commit `.env` to git**
   - Already added to `.gitignore`

2. **Use strong passwords**
   - At least 16 characters
   - Mix of letters, numbers, symbols

3. **Restrict IP access in production**
   - Don't use 0.0.0.0/0 in production
   - Add only your server's IP

4. **Rotate credentials regularly**
   - Change passwords every 90 days
   - Update JWT secret periodically

5. **Enable MongoDB Atlas Monitoring**
   - Set up alerts for unusual activity
   - Monitor connection patterns

## Production Checklist ✅

Before deploying to production:

- [ ] Upgrade from M0 (free) to paid tier for better performance
- [ ] Restrict network access to specific IPs only
- [ ] Enable MongoDB Atlas backup
- [ ] Set up monitoring and alerts
- [ ] Use environment-specific databases (dev, staging, prod)
- [ ] Enable audit logs
- [ ] Review and optimize indexes
- [ ] Set up database connection pooling

## Next Steps 🚀

Now that MongoDB is connected:

1. **Test user registration:**
   ```bash
   # Open client at http://localhost:8080
   # Click "Create Account"
   # Register a new user
   ```

2. **Check MongoDB Atlas:**
   - Go to "Browse Collections"
   - See the new user in the `users` collection

3. **Start chatting:**
   - Register multiple users
   - Search and create chats
   - Send messages
   - Watch data populate in MongoDB

## Useful MongoDB Atlas Features 📊

- **Browse Collections** - View your data
- **Metrics** - Monitor database performance
- **Alerts** - Set up notifications
- **Backup** - Automated backups (paid tiers)
- **Performance Advisor** - Optimization suggestions

---

**Need Help?** 
- MongoDB Atlas Docs: https://docs.atlas.mongodb.com/
- MongoDB University: https://university.mongodb.com/ (Free courses)

**Happy Coding! 🎉**
