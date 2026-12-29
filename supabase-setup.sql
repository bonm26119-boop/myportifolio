-- Supabase schema and seed data for Bonsa Ahmed's portfolio.
-- Run this script in the Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.projects (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  category TEXT NOT NULL,
  badge TEXT NOT NULL,
  image_path TEXT NOT NULL,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  github_url TEXT NOT NULL,
  details_title TEXT NOT NULL,
  details_badge TEXT NOT NULL,
  details_description TEXT NOT NULL,
  highlights TEXT[] NOT NULL DEFAULT '{}',
  details_technologies TEXT[] NOT NULL DEFAULT '{}',
  live_url TEXT NOT NULL DEFAULT '#',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.future_projects (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL,
  phase TEXT NOT NULL,
  progress_percent SMALLINT NOT NULL CHECK (progress_percent BETWEEN 0 AND 100),
  objectives TEXT[] NOT NULL DEFAULT '{}',
  technologies TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.skills (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category TEXT NOT NULL,
  category_description TEXT NOT NULL,
  skill_name TEXT NOT NULL,
  proficiency_percent SMALLINT NOT NULL CHECK (proficiency_percent BETWEEN 0 AND 100),
  tech_tags TEXT[] NOT NULL DEFAULT '{}',
  display_order SMALLINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT skills_category_skill_name_key UNIQUE (category, skill_name)
);

CREATE TABLE IF NOT EXISTS public.contact_messages (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.future_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read projects" ON public.projects;
CREATE POLICY "Public can read projects"
  ON public.projects FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read future projects" ON public.future_projects;
CREATE POLICY "Public can read future projects"
  ON public.future_projects FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read skills" ON public.skills;
CREATE POLICY "Public can read skills"
  ON public.skills FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can submit contact messages" ON public.contact_messages;
CREATE POLICY "Public can submit contact messages"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Keep the display tables read-only for API roles and the message table insert-only.
REVOKE ALL ON TABLE public.projects FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.future_projects FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.skills FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.contact_messages FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.projects TO anon, authenticated;
GRANT SELECT ON TABLE public.future_projects TO anon, authenticated;
GRANT SELECT ON TABLE public.skills TO anon, authenticated;
GRANT INSERT ON TABLE public.contact_messages TO anon, authenticated;

INSERT INTO public.projects (
  slug, title, summary, category, badge, image_path, technologies, github_url,
  details_title, details_badge, details_description, highlights,
  details_technologies, live_url
) VALUES
  (
    'campus-network-traffic-analyzer',
    'Campus Network Traffic Analyzer',
    'A Python packet capture and analysis utility developed to monitor bandwidth usage, inspect network headers, and detect unencrypted transmissions in university computer labs.',
    'systems',
    'Python & Systems',
    'assets/images/project-1.svg',
    ARRAY['Python', 'Scapy', 'Wireshark', 'Linux'],
    'https://github.com/bonm26119-boop',
    'Campus Network Traffic Analyzer',
    'Python & Network Systems',
    'A real-time network traffic packet inspection and anomaly detection utility engineered with Python and Wireshark/Scapy APIs. Developed to analyze protocol handshakes, compute bandwidth utilization, and detect unencrypted transmissions in university lab subnets.',
    ARRAY[
      'Engineered multi-threaded packet capture and analysis pipeline in Python.',
      'Identified unencrypted protocol payloads (plaintext HTTP, FTP, Telnet).',
      'Generated live throughput telemetry graphs and automated security audit logs.',
      'Designed with strict adherence to campus IT security monitoring guidelines.'
    ],
    ARRAY['Python', 'Scapy', 'Wireshark/TShark', 'Linux CLI', 'Matplotlib'],
    '#'
  ),
  (
    'student-portal-course-dashboard',
    'Student Portal & Course Dashboard',
    'A responsive institutional web portal engineered with semantic HTML5, custom CSS styling, and structured databases for course registrations, schedules, and attendance tracking.',
    'web',
    'Web Development',
    'assets/images/project-2.svg',
    ARRAY['HTML5', 'CSS3', 'JavaScript', 'PostgreSQL'],
    'https://github.com/bonm26119-boop',
    'Student Portal & Course Dashboard',
    'Full-Stack Web Development',
    'A responsive institutional web portal engineered with modern semantic HTML5, CSS3, and JavaScript backed by a structured database. Allows students and faculty to track course registration, attendance rates, and assignment feedback seamlessly.',
    ARRAY[
      'Clean, accessible responsive UI crafted with semantic HTML5 and modern CSS Grid/Flexbox.',
      'Role-based dashboard navigation for students and department professors.',
      'Interactive attendance analytics and dynamic grade calculation widgets.',
      'Cross-device verified across mobile phones, tablets, and high-resolution monitors.'
    ],
    ARRAY['HTML5', 'CSS3', 'JavaScript', 'SQL Database', 'REST API'],
    '#'
  ),
  (
    'cloud-infrastructure-auto-backup-tool',
    'Cloud Infrastructure Auto-Backup Tool',
    'Automated multi-threaded backup utility written in Python to archive lab server configurations and SQL database dumps to AWS S3 storage with AES-256 client-side encryption.',
    'cloud',
    'Python & Cloud',
    'assets/images/project-3.svg',
    ARRAY['Python', 'AWS S3', 'Docker', 'Bash'],
    'https://github.com/bonm26119-boop',
    'Cloud Infrastructure Auto-Backup Tool',
    'Software Engineering & Automation',
    'An automated IT backup utility written in Python that archives server directories, code repositories, and local database dumps to secure cloud storage buckets with AES-256 client-side encryption.',
    ARRAY[
      'Automated scheduled backup tasks using configurable cron jobs and Python subprocesses.',
      'Client-side AES-256 file encryption prior to network transmission.',
      'Webhook notification triggers sent to Slack/Discord channels upon backup status.',
      'Incremental file differencing to optimize network bandwidth and cloud storage costs.'
    ],
    ARRAY['Python', 'AWS S3', 'Boto3', 'Docker', 'Bash Scripting'],
    '#'
  ),
  (
    'java-order-processing-engine',
    'Java Order Processing Engine',
    'An object-oriented software system built with Java and Spring, featuring inventory state management, secure endpoints, and a responsive HTML/CSS dashboard.',
    'web',
    'Java & Web',
    'assets/images/project-4.svg',
    ARRAY['Java', 'HTML5', 'CSS3', 'REST API'],
    'https://github.com/bonm26119-boop',
    'Java Enterprise Order Processing Engine',
    'Software Engineering & Java',
    'An object-oriented Java software application implementing scalable design patterns, inventory management, user authentication, and transaction handling with clean RESTful endpoints and a responsive HTML/CSS web frontend.',
    ARRAY[
      'Structured with Object-Oriented Programming (OOP) principles and MVC architecture in Java.',
      'Comprehensive unit testing and transaction integrity validation.',
      'Responsive web client interface built with modern HTML5 and customized CSS styling.',
      'Containerized with Docker for rapid local deployment and consistent execution.'
    ],
    ARRAY['Java', 'Spring Boot', 'HTML5', 'CSS3', 'MySQL', 'Docker'],
    '#'
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  summary = EXCLUDED.summary,
  category = EXCLUDED.category,
  badge = EXCLUDED.badge,
  image_path = EXCLUDED.image_path,
  technologies = EXCLUDED.technologies,
  github_url = EXCLUDED.github_url,
  details_title = EXCLUDED.details_title,
  details_badge = EXCLUDED.details_badge,
  details_description = EXCLUDED.details_description,
  highlights = EXCLUDED.highlights,
  details_technologies = EXCLUDED.details_technologies,
  live_url = EXCLUDED.live_url;

INSERT INTO public.future_projects (
  slug, title, description, status, phase, progress_percent, objectives, technologies
) VALUES
  (
    'enterprise-campus-academic-suite',
    'Enterprise Campus Academic Suite',
    'A comprehensive institutional software platform engineered with Java to manage student course enrollments, automated GPA calculations, timetable scheduling algorithms, and faculty assignment grading.',
    'Active Prototyping',
    'Core Architecture & DB Schema',
    65,
    ARRAY[
      'Strict Model-View-Controller (MVC) architecture in Java.',
      'Responsive, modern web interface crafted with HTML5 & CSS3.',
      'Relational database schema with ACID-compliant transactions.'
    ],
    ARRAY['Java (OOP)', 'HTML5', 'CSS3', 'MySQL']
  ),
  (
    'intelligent-code-review-study-assistant',
    'Intelligent Code Review & Study Assistant',
    'A web-based intelligent coding companion for IT students that analyzes Java and Python code snippets for syntax issues, structural improvements, and time-complexity optimizations.',
    'Architecture Design',
    'Algorithm Design & API Setup',
    40,
    ARRAY[
      'Python backend service handling AST parsing and code analysis.',
      'Interactive browser code editor built with clean HTML and CSS.',
      'Automated quiz generator based on course lecture slides.'
    ],
    ARRAY['Python', 'HTML5', 'CSS3', 'REST API']
  ),
  (
    'modular-it-content-platform-tech-blog',
    'Modular IT Content Platform & Tech Blog',
    'A lightweight, self-hosted web publishing platform designed for IT students to document technical tutorials, publish code walkthroughs, and benchmark system utilities.',
    'Research & Wireframing',
    'Wireframing & Styling Specs',
    30,
    ARRAY[
      'Fast, themeable user interface engineered in HTML5 and CSS3.',
      'Markdown file-based parser implemented in Python.',
      'Zero-dependency lightweight design optimized for high performance.'
    ],
    ARRAY['HTML5', 'CSS3 Flexbox', 'Python', 'Markdown']
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  status = EXCLUDED.status,
  phase = EXCLUDED.phase,
  progress_percent = EXCLUDED.progress_percent,
  objectives = EXCLUDED.objectives,
  technologies = EXCLUDED.technologies;

INSERT INTO public.skills (
  category, category_description, skill_name, proficiency_percent, tech_tags, display_order
) VALUES
  (
    'HTML5',
    'Semantic Markup & Structure',
    'Semantic HTML5 Tags',
    92,
    ARRAY['Semantic Tags', 'Web Standards', 'Audio/Video'],
    1
  ),
  (
    'HTML5',
    'Semantic Markup & Structure',
    'Accessibility (a11y)',
    88,
    ARRAY['Semantic Tags', 'Web Standards', 'Audio/Video'],
    2
  ),
  (
    'HTML5',
    'Semantic Markup & Structure',
    'Forms & SEO Meta',
    90,
    ARRAY['Semantic Tags', 'Web Standards', 'Audio/Video'],
    3
  ),
  (
    'CSS3',
    'Modern Responsive Design',
    'Flexbox & CSS Grid',
    90,
    ARRAY['Dark/Light Themes', 'Glassmorphism', 'Transitions'],
    4
  ),
  (
    'CSS3',
    'Modern Responsive Design',
    'Responsive Media Queries',
    88,
    ARRAY['Dark/Light Themes', 'Glassmorphism', 'Transitions'],
    5
  ),
  (
    'CSS3',
    'Modern Responsive Design',
    'Animations & Variables',
    85,
    ARRAY['Dark/Light Themes', 'Glassmorphism', 'Transitions'],
    6
  ),
  (
    'Java',
    'Object-Oriented Programming',
    'OOP Principles (Inheritance, Polymorphism)',
    85,
    ARRAY['JDK 17/21', 'JUnit Testing', 'Design Patterns'],
    7
  ),
  (
    'Java',
    'Object-Oriented Programming',
    'Data Structures & Collections',
    82,
    ARRAY['JDK 17/21', 'JUnit Testing', 'Design Patterns'],
    8
  ),
  (
    'Java',
    'Object-Oriented Programming',
    'Exception Handling & File I/O',
    80,
    ARRAY['JDK 17/21', 'JUnit Testing', 'Design Patterns'],
    9
  )
ON CONFLICT (category, skill_name) DO UPDATE SET
  category_description = EXCLUDED.category_description,
  proficiency_percent = EXCLUDED.proficiency_percent,
  tech_tags = EXCLUDED.tech_tags,
  display_order = EXCLUDED.display_order;
