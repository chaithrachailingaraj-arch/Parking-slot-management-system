import { Router } from 'express';
import crypto from 'crypto';
import { db } from '../db.ts';
import { hashPassword, verifyPassword, generateToken, requireAuth, AuthenticatedRequest } from '../auth.ts';

export const authRouter = Router();

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^])[A-Za-z\d@$!%*?&#^]{8,}$/;
const PHONE_REGEX = /^[0-9+ -]{10,15}$/;

// POST /api/register
authRouter.post('/register', (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      mobile_number,
      password,
      confirmPassword,
      vehicle_number,
      vehicle_type,
      acceptTerms
    } = req.body;

    const effectivePhone = (phone || mobile_number || '').trim();

    // 1. Required fields
    if (!name || !email || !effectivePhone || !password) {
      return res.status(400).json({ error: 'Please provide all required fields (Full Name, Email, Mobile Number, Password).' });
    }

    if (acceptTerms === false) {
      return res.status(400).json({ error: 'You must accept the Terms and Conditions to register.' });
    }

    // 2. Mobile validation
    if (!PHONE_REGEX.test(effectivePhone)) {
      return res.status(400).json({ error: 'Please enter a valid mobile number (at least 10 digits).' });
    }

    // 3. Password match & complexity
    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({ error: 'Password and Confirm Password do not match.' });
    }

    if (!PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        error: 'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&#^).'
      });
    }

    // 4. Email uniqueness check
    const emailNorm = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(emailNorm);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email address is already registered. Please login.' });
    }

    const userId = `usr-${Date.now().toString(36)}-${Math.floor(100 + Math.random() * 900)}`;
    const passwordHash = hashPassword(password);
    const vType = vehicle_type || 'Car';
    const vNum = vehicle_number ? vehicle_number.trim().toUpperCase() : '';

    db.prepare(`
      INSERT INTO users (id, name, email, phone, password_hash, vehicle_number, vehicle_type, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'user', 1)
    `).run(userId, name.trim(), emailNorm, effectivePhone, passwordHash, vNum, vType);

    // Initial welcome notification
    db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      `notif-${Date.now()}`,
      userId,
      'Welcome to Smart Parking!',
      'Your account is ready. You can now reserve Standard and VIP parking slots in real time.',
      'system'
    );

    const user = {
      id: userId,
      name: name.trim(),
      email: emailNorm,
      phone: effectivePhone,
      vehicle_number: vNum,
      vehicle_type: vType,
      role: 'user' as const,
      is_active: 1
    };

    const token = generateToken(user);
    res.status(201).json({
      message: 'Account registered successfully! Redirecting to login...',
      token,
      user
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

// POST /api/login
authRouter.post('/login', (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const emailNorm = email.trim().toLowerCase();
    const user = db.prepare(`
      SELECT id, name, email, phone, password_hash, vehicle_number, vehicle_type, role, is_active
      FROM users WHERE email = ?
    `).get(emailNorm) as any;

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password. Please try again.' });
    }

    if (user.is_active === 0) {
      return res.status(403).json({ error: 'This account has been deactivated by administrator. Please contact support.' });
    }

    const isMatch = verifyPassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password. Please try again.' });
    }

    const authUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      vehicle_number: user.vehicle_number || '',
      vehicle_type: user.vehicle_type || 'Car',
      role: user.role as 'user' | 'admin',
      is_active: user.is_active
    };

    const token = generateToken(authUser);

    res.json({
      message: 'Login successful',
      token,
      user: authUser
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// POST /api/admin/login - dedicated secure admin login
authRouter.post('/admin/login', (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(401).json({ error: 'Invalid Admin Credentials' });
    }

    const emailNorm = email.trim().toLowerCase();
    const allowedAdminEmails = ['admin@gmail.com', 'admin@gmaill.com'];

    // Verify exact required admin credentials
    if (!allowedAdminEmails.includes(emailNorm) || password !== 'admin#123') {
      return res.status(401).json({ error: 'Invalid Admin Credentials' });
    }

    const user = db.prepare(`
      SELECT id, name, email, phone, password_hash, vehicle_number, vehicle_type, role, is_active
      FROM users WHERE email = ?
    `).get(emailNorm) as any;

    if (!user || user.role !== 'admin' || user.is_active === 0) {
      return res.status(401).json({ error: 'Invalid Admin Credentials' });
    }

    const authUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      vehicle_number: user.vehicle_number || '',
      vehicle_type: user.vehicle_type || 'Car',
      role: 'admin' as const,
      is_active: user.is_active
    };

    const token = generateToken(authUser);

    res.json({
      message: 'Admin login successful',
      token,
      user: authUser
    });
  } catch (err: any) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Internal server error during admin login.' });
  }
});

// GET /api/me
authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const stats = db.prepare(`
    SELECT
      COUNT(id) as total_bookings,
      COALESCE(SUM(CASE WHEN status = 'completed' THEN COALESCE(final_amount, estimated_amount) ELSE 0 END), 0) as total_spent
    FROM bookings WHERE user_id = ?
  `).get(user.id) as { total_bookings: number; total_spent: number };

  const activeBooking = db.prepare(`
    SELECT b.*, s.slot_number, s.parking_type as slot_parking_type, a.name as area_name, f.floor_name
    FROM bookings b
    JOIN parking_slots s ON b.slot_id = s.id
    JOIN parking_areas a ON s.area_id = a.id
    JOIN parking_floors f ON s.floor_id = f.id
    WHERE b.user_id = ? AND b.status IN ('active', 'confirmed')
    ORDER BY b.created_at DESC LIMIT 1
  `).get(user.id);

  res.json({
    user,
    stats,
    activeBooking: activeBooking || null
  });
});

// PUT /api/profile - update user profile details
authRouter.put('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { name, phone, mobile_number, vehicle_number, vehicle_type } = req.body;

    const newName = (name || user.name).trim();
    const newPhone = (phone || mobile_number || user.phone).trim();
    const newVNum = vehicle_number !== undefined ? vehicle_number.trim().toUpperCase() : user.vehicle_number;
    const newVType = vehicle_type || user.vehicle_type || 'Car';

    if (!PHONE_REGEX.test(newPhone)) {
      return res.status(400).json({ error: 'Please enter a valid mobile number.' });
    }

    db.prepare(`
      UPDATE users
      SET name = ?, phone = ?, vehicle_number = ?, vehicle_type = ?
      WHERE id = ?
    `).run(newName, newPhone, newVNum, newVType, user.id);

    const updatedUser = {
      ...user,
      name: newName,
      phone: newPhone,
      vehicle_number: newVNum,
      vehicle_type: newVType
    };

    res.json({
      message: 'Profile updated successfully!',
      user: updatedUser
    });
  } catch (err: any) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// PUT /api/profile/password - change user password
authRouter.put('/profile/password', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!;
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirm password do not match.' });
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      return res.status(400).json({
        error: 'New password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&#^).'
      });
    }

    const dbUser = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id) as any;
    if (!verifyPassword(currentPassword, dbUser.password_hash)) {
      return res.status(401).json({ error: 'Incorrect current password.' });
    }

    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);

    res.json({ message: 'Password changed successfully.' });
  } catch (err: any) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Failed to change password.' });
  }
});

// POST /api/forgot-password - generate reset token
authRouter.post('/forgot-password', (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Please enter your registered email address.' });
    }

    const emailNorm = email.trim().toLowerCase();
    const user = db.prepare('SELECT id, name FROM users WHERE email = ?').get(emailNorm) as any;

    if (!user) {
      return res.json({
        message: 'If an account exists with this email address, password reset instructions have been generated.',
      });
    }

    // Generate secure token (6-digit numeric OTP / alphanumeric code for demo convenience)
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1 hour

    db.prepare('UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE id = ?').run(resetToken, expiry, user.id);

    res.json({
      message: 'Password reset code generated. Use this code to set your new password.',
      resetToken, // Returned in demo environment for instant testing
      email: emailNorm
    });
  } catch (err: any) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Failed to process password recovery.' });
  }
});

// POST /api/reset-password - verify token and update password
authRouter.post('/reset-password', (req, res) => {
  try {
    const { email, resetToken, newPassword, confirmPassword } = req.body;

    if (!email || !resetToken || !newPassword) {
      return res.status(400).json({ error: 'Email, reset token, and new password are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New password and confirm password do not match.' });
    }

    if (!PASSWORD_REGEX.test(newPassword)) {
      return res.status(400).json({
        error: 'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&#^).'
      });
    }

    const emailNorm = email.trim().toLowerCase();
    const user = db.prepare('SELECT id, reset_token, reset_token_expiry FROM users WHERE email = ?').get(emailNorm) as any;

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (!user.reset_token || user.reset_token !== resetToken.trim()) {
      return res.status(400).json({ error: 'Invalid or incorrect reset token.' });
    }

    if (user.reset_token_expiry && new Date(user.reset_token_expiry).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Reset token has expired. Please request a new one.' });
    }

    const newHash = hashPassword(newPassword);
    db.prepare('UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?').run(newHash, user.id);

    res.json({ message: 'Password has been successfully updated! You can now log in.' });
  } catch (err: any) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to update password.' });
  }
});

// POST /api/logout
authRouter.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});
