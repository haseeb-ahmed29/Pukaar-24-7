import bcrypt from 'bcryptjs';
import { getRepo } from '../store/repository.js';
import { sanitizeUser, signAuthToken } from '../middleware/auth.js';

export async function registerCitizen(req, res, next) {
  try {
    const { fullName, phone, email, password, bloodGroup = 'Unknown' } = req.body || {};
    if (!fullName || !phone || !email || !password) {
      return res.status(400).json({
        ok: false,
        error: 'Full Name, Phone, Email, and Password are required.',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
    }

    const repo = getRepo();
    const existing = await repo.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await repo.createUser({
      email: String(email).toLowerCase().trim(),
      passwordHash,
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      role: 'citizen',
      bloodGroup,
      allergies: [],
      medicalConditions: [],
      medications: [],
      emergencyContacts: [],
    });

    const token = signAuthToken(user);
    res.status(201).json({ ok: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function loginCitizen(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }
    const user = await getRepo().findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    if (user.role !== 'citizen') {
      return res.status(403).json({
        ok: false,
        error: 'This is a Responder/Admin account. Please sign in at /admin.',
      });
    }
    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
    }
    const token = signAuthToken(user);
    res.json({ ok: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function registerAdmin(req, res, next) {
  try {
    const { fullName, phone, email, password, callSign = 'CMD-02' } = req.body || {};
    if (!fullName || !phone || !email || !password) {
      return res.status(400).json({
        ok: false,
        error: 'Full Name, Phone, Email, and Password are required.',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters.' });
    }

    const repo = getRepo();
    const existing = await repo.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await repo.createUser({
      email: String(email).toLowerCase().trim(),
      passwordHash,
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      role: 'responder',
      callSign: String(callSign).trim().toUpperCase(),
      bloodGroup: 'Unknown',
    });

    const token = signAuthToken(user);
    res.status(201).json({ ok: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'Email and password are required.' });
    }
    const user = await getRepo().findUserByEmail(email);
    if (!user || !user.passwordHash) {
      return res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
    }
    if (user.role !== 'admin' && user.role !== 'responder') {
      return res.status(403).json({
        ok: false,
        error: 'Citizen accounts cannot access the Responder Command Center.',
      });
    }
    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ ok: false, error: 'Invalid admin credentials.' });
    }
    const token = signAuthToken(user);
    res.json({ ok: true, token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = await getRepo().getProfile(req.auth.sub);
    if (!user) return res.status(404).json({ ok: false, error: 'Account not found.' });
    res.json({ ok: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
}
