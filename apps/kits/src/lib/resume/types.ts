export interface Project {
  title: string;
  description: string;
  liveUrl: string;
  githubUrl: string;
  tech: string[];
  image?: string; // building without image sometimes
  status: 'online' | 'building';
  achievements?: string[];
}

export interface Experience {
  role: string;
  company: string;
  period: string;
  location: string;
  website?: string;
  achievements?: string[];
  type?: string; 
}

export interface Education {
  title: string;
  subtitle: string;
  date: string;
  achievements?: string[];
}

export interface Certification {
  title: string;
  issuer: string;
  date: string;
  link?: string;
  description?: string;
  image?: string;
  badge?: string;
  credentialId?: string;
  skills?: string[];
}

export interface Volunteer {
  role: string;
  organization: string;
  period: string;
  description: string;
  url?: string;
}

export interface ResumeData {
  personalInfo: {
    name: string;
    role: string;
    phone: string;
    email: string;
    linkedin: string;
    github: string;
    website: string;
  };
  skills: {
    languages: string;
    frameworks: string;
    tools: string;
  };
  experiences: Experience[];
  projects: Project[];
  education: Education[];
  certifications: Certification[];
  volunteering: Volunteer[];
  interests: {
    openSource?: string;
    contentCreation?: string;
    hobbies?: string;
  };
}
