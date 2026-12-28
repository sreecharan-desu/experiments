import express, { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import { body, validationResult } from 'express-validator';
import dotenv from 'dotenv';
import User from './models/user';
import Announcement from './models/announcement';
import Campaign from './models/campaign';
import Fundraiser from './models/fundraiser';
import About from './models/about';
import Why from './models/why';
import HelpOption from './models/helpOption';
import Testimonial from './models/testimonial';
import UrgentHelpAlert from './models/urgentHelpAlert';
import HomePage from './models/homePage';
import Image from './models/image';
import EnhancedHeroSection from './models/enhancedHeroSection';

dotenv.config();

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Environment Variables
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/hho';

// MongoDB Connection
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch((err: Error) => console.error('MongoDB connection error:', err));

// Middleware to verify JWT
interface AuthRequest extends Request {
  user?: { userId: string };
}

const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    console.log('No token provided');
    return res.status(401).json({ message: 'Access denied: No token provided' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    req.user = decoded;
    next();
  } catch (err) {
    console.log('Invalid12:52 PM IST on Sunday, July 27, 2025 Invalid token:', err);
    res.status(403).json({ message: 'Invalid token' });
  }
};

// Validation Middleware
const validateUser = [
  body('email').isEmail().withMessage('Invalid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

const validateAnnouncement = [
  body('title').notEmpty().withMessage('Title is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('priority').isIn(['low', 'medium', 'high']).optional().withMessage('Invalid priority'),
];

const validateCampaign = [
  body('name').notEmpty().withMessage('Name is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('status').isIn(['active', 'completed']).optional().withMessage('Invalid status'),
];

const validateFundraiser = [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('targetAmount').isInt({ min: 1 }).withMessage('Target amount must be a positive integer'),
];

const validateImage = [
  body('title').notEmpty().withMessage('Title is required'),
  body('url').isURL().withMessage('Valid URL is required'),
  body('downloadUrl').isURL().withMessage('Valid download URL is required'),
  body('width').isInt({ min: 1 }).optional().withMessage('Width must be a positive integer'),
  body('height').isInt({ min: 1 }).optional().withMessage('Height must be a positive integer'),
  body('cloudinaryPublicId').notEmpty().withMessage('Cloudinary public ID is required'),
];

const validateBulkImages = [
  body('images').isArray().withMessage('Images must be an array'),
  body('images.*.title').notEmpty().withMessage('Title is required for each image'),
  body('images.*.url').isURL().withMessage('Valid URL is required for each image'),
  body('images.*.downloadUrl').isURL().withMessage('Valid download URL is required for each image'),
  body('images.*.width').isInt({ min: 1 }).optional().withMessage('Width must be a positive integer'),
  body('images.*.height').isInt({ min: 1 }).optional().withMessage('Height must be a positive integer'),
  body('images.*.cloudinaryPublicId').notEmpty().withMessage('Cloudinary public ID is required for each image'),
];

const validateEnhancedHeroSection = [
  body('heroMessages').isArray().withMessage('Hero messages must be an array'),
  body('heroMessages[*].title').notEmpty().withMessage('Title is required'),
  body('features').isArray().withMessage('Features must be an array'),
];

const validate = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation errors:', errors.array());
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// Auth Routes
app.post('/api/auth/register', validateUser, validate, async (req: Request, res: Response) => {
  try {
    // Anyone who registers gets full admin access, so only the very first account
    // can be created without logging in. After that a signed-in admin must do it.
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];
      try {
        if (!token) throw new Error('No token provided');
        jwt.verify(token, JWT_SECRET);
      } catch {
        return res.status(401).json({ message: 'Only a logged-in admin can register new users' });
      }
    }
    const { email, password } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ email, password: hashedPassword });
    await user.save();
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err: any) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/auth/login', validateUser, validate, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Main API Route to Return apiData Structure
app.get('/api/data', async (req: Request, res: Response) => {
  try {
    const [
      aboutData,
      whyData,
      campaigns,
      announcements,
      fundraiser,
      helpOptions,
      urgentHelpAlert,
      homePage,
      testimonials,
      images,
      heroSection,
    ] = await Promise.all([
      About.findOne(),
      Why.findOne(),
      Campaign.find(),
      Announcement.find(),
      Fundraiser.findOne().sort({ createdAt: -1 }),
      HelpOption.find(),
      UrgentHelpAlert.findOne(),
      HomePage.findOne(),
      Testimonial.find(),
      Image.find(),
      EnhancedHeroSection.findOne(),
    ]);

    const response = [
      {
        component: "ProfessionalSections",
        data: {
          about: aboutData || {
            title: "About HHO",
            highlightedTitle: "HHO",
            description: "A student-led nonprofit at RGUKT Ongole, dedicated to providing financial assistance for health challenges, empowering education, and fostering community support through sustainable initiatives.",
            stats: [
              { value: "2024", label: "Established" },
              { value: "500+", label: "Students Helped" },
              { value: "₹5L+", label: "Funds Raised" },
            ],
            sectionLabel: "About Our Organization",
          },
          why: whyData || {
            title: "Why HHO Matters",
            highlightedTitle: "Matters",
            description: "Our three core pillars drive meaningful change in our community",
            sectionLabel: "Our Impact Areas",
            pillars: [
              {
                icon: "Heart",
                title: "Compassion",
                description: "Supporting students in medical emergencies with immediate financial assistance and emotional support.",
                color: "red",
                stats: "50+ Cases Resolved",
              },
              {
                icon: "Lightbulb",
                title: "Education",
                description: "Empowering through WhatsApp mentorship groups, academic resources, and career guidance.",
                color: "blue",
                stats: "10+ Study Groups",
              },
              {
                icon: "Users",
                title: "Community",
                description: "Building unity through eco-friendly events, cultural programs, and collaborative initiatives.",
                color: "green",
                stats: "1000+ Participants",
              },
            ],
          },
          campaigns: {
            title: "Ongoing & Past Campaigns",
            highlightedTitle: "Campaigns",
            description: "Discover the initiatives that are creating lasting impact in our community",
            sectionLabel: "Our Initiatives",
            events: campaigns.map((c) => ({
              name: c.name,
              date: c.date,
              description: c.description,
              impact: c.impact,
              status: c.status,
            })),
          },
        },
      },
      {
        component: "AnnouncementsPreview",
        data: {
          sectionLabel: "Latest Updates",
          title: "Announcements",
          highlightedTitle: "Announcements",
          announcements: announcements.map((a, index) => ({
            id: index + 1,
            title: a.title,
            message: a.message,
            time: a.time,
            location: a.location,
            priority: a.priority,
          })),
          loadingMessage: "Loading announcements...",
          errorMessage: "Failed to load, showing mock data.",
        },
      },
      {
        component: "CurrentFundraiser",
        data: fundraiser || {
          sectionLabel: "Active Campaign",
          title: "Fundraiser: Aavirbhav 2025",
          highlightedTitle: "Aavirbhav 2025",
          description: "Support Aavirbhav 2025 to create unforgettable memories for RGUKT Ongole students.",
          targetAmount: 340000,
          currentAmount: 204000,
          stats: [
            { icon: "Users", title: "Contributors", value: "150+", color: "emerald" },
            { icon: "Calendar", title: "Days Left", value: "28", color: "blue" },
            { icon: "TrendingUp", title: "Progress", value: "60%", color: "purple" },
          ],
          ctaSection: {
            title: "Every Contribution Counts!",
            description: "Your support ensures Aavirbhav 2025 creates lasting memories for our RGUKT Ongole community.",
            buttons: [
              { text: "Contact", style: "bg-white text-red-600" },
              { text: "Learn More", style: "border border-white text-white" },
            ],
          },
          buttons: [
            { text: "Donate", icon: "IndianRupee" },
            { text: "All Fundraisers", icon: "ArrowRight" },
          ],
        },
      },
      {
        component: "ProfessionalHelpSection",
        data: {
          sectionLabel: "Get Involved",
          title: "How You Can Help",
          highlightedTitle: "Help",
          description: "Choose the way that works best for you. Every contribution, no matter the size, creates meaningful change in our community.",
          helpOptions: helpOptions.map((h) => ({
            icon: h.icon,
            title: h.title,
            subtitle: h.subtitle,
            description: h.description,
            color: h.color,
            impact: h.impact,
            cta: h.cta,
          })),
          ctaSection: {
            title: "Ready to Make a Difference?",
            description: "Join hundreds of supporters who are already creating positive change. Start with any option above or contact us to explore custom ways to help.",
            buttons: [
              { text: "Contact Us", style: "bg-white text-red-600" },
              { text: "Learn More", style: "border-2 border-white text-white" },
            ],
          },
        },
      },
      {
        component: "EnhancedHeroSection",
        data: heroSection || {
          heroMessages: [
            {
              title: "Small Acts. Big Impact",
              highlightedWords: ["Big"],
              subtitle: "Together, we create hope and support during life's most challenging moments. Join our community dedicated to making a meaningful difference.",
              cta: "Start Making a Difference",
            },
          ],
          features: [
            { icon: "Shield", text: "Registered Charity", color: "text-green-500" },
            { icon: "Users", text: "Community Driven", color: "text-blue-500" },
            { icon: "Heart", text: "Transparent Impact", color: "text-purple-500" },
          ],
          accessibility: {
            skipLink: "Skip to main content",
            logoAlt: "Charity organization logo",
          },
        },
      },
      {
        component: "StoriesOfImpact",
        data: {
          title: "See why people love HHO",
          highlightedTitle: "HHO",
          description: "Read the impact we’ve had from people across communities.",
          testimonials: [
            testimonials.slice(0, 3),
            testimonials.slice(3, 6),
            testimonials.slice(6, 9),
          ],
        },
      },
      {
        component: "UrgentHelpAlert",
        data: urgentHelpAlert || {
          title: "Urgent Help Alert",
          description: "We have received an urgent request for assistance. If you can help or know someone who can, please reach out to us immediately.",
          subtitle: "A student needs immediate support",
          contactMethods: [
            {
              method: "Call Now",
              description: "Available 24/7",
              value: "+91 79819 37656",
              icon: "Phone",
              color: "red",
            },
            {
              method: "Send Message",
              description: "Quick response",
              value: "hho@rguktong.ac.in",
              icon: "MessageCircle",
              color: "blue",
            },
          ],
          buttons: [
            { text: "Request Help Now", icon: "ArrowRight", style: "bg-red-600 text-white" },
            { text: "Emergency Guidelines", icon: "Clock", style: "border-2 border-red-600 text-red-600" },
          ],
        },
      },
      {
        component: "HomePage",
        data: homePage || {
          header: {
            logoAlt: "HHO Logo",
            brand: "HHO",
            navItems: [
              { name: "About", ref: "aboutRef" },
              { name: "Initiatives", ref: "initiativesRef" },
              { name: "Events", ref: "eventsRef" },
              { name: "Impact", ref: "impactRef" },
            ],
            buttons: [
              { text: "Donate", style: "bg-red-600 text-white" },
              { text: "Need Help", style: "bg-red-600 text-white" },
            ],
          },
          helpPopup: {
            title: "Need Help?",
            icon: "HelpCircle",
            details: [
              {
                icon: "MapPin",
                label: "Address",
                content: ["Santhanutalapadu, 523225", "Andhra Pradesh, India"],
              },
              {
                icon: "Phone",
                label: "Phone",
                content: ["+91 79819 37656"],
              },
              {
                icon: "Mail",
                label: "Email",
                content: ["hho@rguktong.ac.in"],
                link: "mailto:hho@rguktong.ac.in",
              },
            ],
          },
          donatePopup: {
            motivationalMessages: [
              "Your donation can change lives! Every contribution brings hope and support.",
              "Together, we can make a difference—donate today!",
              "Every small act of kindness creates a ripple of hope. Be the change!",
            ],
            paymentMethods: [
              {
                label: "Bank Transfer",
                content: [
                  "Account Name: Helping Hands Organization",
                  "Bank: State Bank of India",
                  "Account Number: 1234567890",
                  "IFSC Code: SBIN0001234",
                  "Branch: Santhanutalapadu",
                ],
              },
              {
                label: "UPI Payment",
                content: ["UPI ID: 7981937656@okbizaxis"],
                qr: "/upi-qr.png",
              },
              {
                label: "Other Methods",
                content: [
                  "PayPal: donate@hho.org",
                  "Google Pay: +91 79819 37656",
                ],
              },
            ],
            donationStats: {
              totalDonations: 15000,
              goal: 50000,
            },
            donationMessageTemplate: "Your donation of ₹{amount} {recurring} will help us {impact}. Thank you, {donorName}!",
            impactMessages: {
              "5000+": "transform communities",
              "1000-4999": "make a big impact",
              default: "support our cause",
            },
          },
          confirmationModal: {
            title: "Thank You for Your Donation!",
            message: "Your contribution of ₹{amount} will make a significant impact. We’ll send you a confirmation email soon.",
            button: "Close",
          },
        },
      },
      {
        component: "DriveGallery",
        data: {
          images: images.map((img, index) => ({
            id: (index + 1).toString(),
            url: img.url,
            title: img.title,
            width: img.width,
            height: img.height,
            downloadUrl: img.downloadUrl,
          })),
        },
      },
    ];

    res.json(response);
  } catch (err: any) {
    console.error('Data fetch error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Admin Routes for EnhancedHeroSection
app.get('/api/admin/hero', authenticateToken, async (req: Request, res: Response) => {
  try {
    const hero = await EnhancedHeroSection.findOne();
    res.json(hero);
  } catch (err: any) {
    console.error('Hero fetch error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/admin/hero', authenticateToken, validateEnhancedHeroSection, validate, async (req: Request, res: Response) => {
  try {
    const hero = new EnhancedHeroSection(req.body);
    await hero.save();
    res.status(201).json(hero);
  } catch (err: any) {
    console.error('Hero creation error:', err);
    res.status(400).json({ message: 'Failed to create hero section', error: err.message });
  }
});

app.put('/api/admin/hero/:id', authenticateToken, validateEnhancedHeroSection, validate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const hero = await EnhancedHeroSection.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!hero) {
      return res.status(404).json({ message: 'Hero section not found' });
    }
    res.json(hero);
  } catch (err: any) {
    console.error('Hero update error:', err);
    res.status(400).json({ message: 'Failed to update hero section', error: err.message });
  }
});

// Admin Routes for Announcements
app.get('/api/admin/announcements', authenticateToken, async (req: Request, res: Response) => {
  try {
    const announcements = await Announcement.find();
    res.json(announcements);
  } catch (err: any) {
    console.error('Announcements fetch error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/admin/announcements', authenticateToken, validateAnnouncement, validate, async (req: Request, res: Response) => {
  try {
    const { _id, ...data } = req.body;
    const announcement = new Announcement(data);
    await announcement.save();
    res.status(201).json(announcement);
  } catch (err: any) {
    console.error('Announcement creation error:', err);
    res.status(400).json({ message: 'Failed to create announcement', error: err.message });
  }
});

app.put('/api/admin/announcements/:id', authenticateToken, validateAnnouncement, validate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const announcement = await Announcement.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    res.json(announcement);
  } catch (err: any) {
    console.error('Announcement update error:', err);
    res.status(400).json({ message: 'Failed to update announcement', error: err.message });
  }
});

app.delete('/api/admin/announcements/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const announcement = await Announcement.findByIdAndDelete(id);
    if (!announcement) {
      return res.status(404).json({ message: 'Announcement not found' });
    }
    res.json({ message: 'Announcement deleted successfully' });
  } catch (err: any) {
    console.error('Announcement deletion error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Admin Routes for Campaigns
app.get('/api/admin/campaigns', authenticateToken, async (req: Request, res: Response) => {
  try {
    const campaigns = await Campaign.find();
    res.json(campaigns);
  } catch (err: any) {
    console.error('Campaigns fetch error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/admin/campaigns', authenticateToken, validateCampaign, validate, async (req: Request, res: Response) => {
  try {
    const { _id, ...data } = req.body;
    const campaign = new Campaign(data);
    await campaign.save();
    res.status(201).json(campaign);
  } catch (err: any) {
    console.error('Campaign creation error:', err);
    res.status(400).json({ message: 'Failed to create campaign', error: err.message });
  }
});

app.put('/api/admin/campaigns/:id', authenticateToken, validateCampaign, validate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const campaign = await Campaign.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }
    res.json(campaign);
  } catch (err: any) {
    console.error('Campaign update error:', err);
    res.status(400).json({ message: 'Failed to update campaign', error: err.message });
  }
});

app.delete('/api/admin/campaigns/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const campaign = await Campaign.findByIdAndDelete(id);
    if (!campaign) {
      return res.status(404).json({ message: 'Campaign not found' });
    }
    res.json({ message: 'Campaign deleted successfully' });
  } catch (err: any) {
    console.error('Campaign deletion error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Admin Routes for Fundraisers
app.get('/api/admin/fundraisers', authenticateToken, async (req: Request, res: Response) => {
  try {
    const fundraisers = await Fundraiser.find();
    res.json(fundraisers);
  } catch (err: any) {
    console.error('Fundraisers fetch error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/admin/fundraisers', authenticateToken, validateFundraiser, validate, async (req: Request, res: Response) => {
  try {
    const { _id, ...data } = req.body;
    const fundraiser = new Fundraiser(data);
    await fundraiser.save();
    res.status(201).json(fundraiser);
  } catch (err: any) {
    console.error('Fundraiser creation error:', err);
    res.status(400).json({ message: 'Failed to create fundraiser', error: err.message });
  }
});

app.put('/api/admin/fundraisers/:id', authenticateToken, validateFundraiser, validate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const fundraiser = await Fundraiser.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!fundraiser) {
      return res.status(404).json({ message: 'Fundraiser not found' });
    }
    res.json(fundraiser);
  } catch (err: any) {
    console.error('Fundraiser update error:', err);
    res.status(400).json({ message: 'Failed to update fundraiser', error: err.message });
  }
});

app.delete('/api/admin/fundraisers/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const fundraiser = await Fundraiser.findByIdAndDelete(id);
    if (!fundraiser) {
      return res.status(404).json({ message: 'Fundraiser not found' });
    }
    res.json({ message: 'Fundraiser deleted successfully' });
  } catch (err: any) {
    console.error('Fundraiser deletion error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Admin Routes for Images
app.get('/api/admin/images', authenticateToken, async (req: Request, res: Response) => {
  try {
    const images = await Image.find();
    res.json(images);
  } catch (err: any) {
    console.error('Images fetch error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.post('/api/admin/images', authenticateToken, validateImage, validate, async (req: Request, res: Response) => {
  try {
    const { title, url, downloadUrl, width = 400, height = 300, cloudinaryPublicId } = req.body;
    const image = new Image({ title, url, downloadUrl, width, height, cloudinaryPublicId });
    await image.save();
    res.status(201).json(image);
  } catch (err: any) {
    console.error('Image creation error:', err);
    res.status(400).json({ message: 'Failed to save image metadata', error: err.message });
  }
});

app.post('/api/admin/images/bulk', authenticateToken, validateBulkImages, validate, async (req: Request, res: Response) => {
  try {
    const { images } = req.body;
    const savedImages = await Image.insertMany(images);
    res.status(201).json(savedImages);
  } catch (err: any) {
    console.error('Bulk image creation error:', err);
    res.status(400).json({ message: 'Failed to save image metadata', error: err.message });
  }
});

app.put('/api/admin/images/:id', authenticateToken, validateImage, validate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, url, downloadUrl, width, height, cloudinaryPublicId } = req.body;
    const image = await Image.findByIdAndUpdate(id, { title, url, downloadUrl, width, height, cloudinaryPublicId }, { new: true, runValidators: true });
    if (!image) {
      return res.status(404).json({ message: 'Image not found' });
    }
    res.json(image);
  } catch (err: any) {
    console.error('Image update error:', err);
    res.status(400).json({ message: 'Failed to update image', error: err.message });
  }
});

app.delete('/api/admin/images/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const image = await Image.findByIdAndDelete(id);
    if (!image) {
      return res.status(404).json({ message: 'Image not found' });
    }
    res.json({ message: 'Image metadata deleted successfully' });
  } catch (err: any) {
    console.error('Image deletion error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

app.listen(5000, () => console.log('Server running on port 5000'));