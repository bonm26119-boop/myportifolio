# Bonsa Ahmed - IT Student Personal Portfolio Website

A modern, responsive, and professional personal portfolio website designed and developed for **Bonsa Ahmed**, an **Information Technology (IT) student** in the **Department of Information Technology**, specializing in **Web Development** and **Software Engineering**.

Built with clean semantic **HTML5**, modern **CSS3** (with Dark/Light mode), and vanilla **JavaScript**.

---

## 👨‍💻 Student Profile

- **Name**: Bonsa Ahmed
- **Profession**: IT Student
- **Department**: Department of Information Technology
- **Core Skills**: HTML, CSS, Java
- **Key Interests**: Web Development & Software Engineering

---

## 📁 Project Structure & File Purpose

```
myportifolio/
├── index.html                  # Main HTML markup containing all semantic sections
├── style.css                   # Design system, responsive layout, themes & animations
├── script.js                   # Interactive controls, 3D-style scene & portfolio behavior
├── supabase-setup.sql           # Supabase tables, RLS policies & portfolio seed data
├── assets/
│   └── images/                 # Crisp vector SVG illustrations and architecture diagrams
│       ├── profile-bonsa.jpg   # User-provided portrait used in Hero and About Me
│       ├── hero-avatar.svg     # Original terminal mockup artwork
│       ├── profile-user.svg    # Original vector avatar artwork
│       ├── future-projects.svg # Future Projects roadmap illustration
│       ├── project-1.svg       # Network Traffic Analyzer illustration (Python)
│       ├── project-2.svg       # Student Portal Dashboard illustration (HTML & CSS)
│       ├── project-3.svg       # Cloud Auto-Backup Tool illustration (Python)
│       ├── project-4.svg       # Java Order Processing Engine illustration (Java)
│       ├── project-5.svg       # Retained artwork for an unfeatured scanner project
│       └── project-6.svg       # Retained artwork for an unfeatured finance project
└── README.md                   # Project documentation and guide
```

---

## 🌟 Included Sections

1. **Header & Navigation Bar**:
   - Fixed, translucent blurred header (`backdrop-filter: blur(16px)`).
   - Brand logo `<Bonsa Ahmed />`.
   - Responsive links: `Home`, `About`, `Skills`, `Projects`, `Future Projects`, `Contact`.
   - ScrollSpy active link highlighting.
   - Dark/Light mode theme switch with `localStorage` memory.
   - Mobile hamburger drawer menu.

2. **Home (Hero) Section**:
   - Badge: `IT Student • Department of Information Technology`.
   - Greeting: `Hi, I'm Bonsa Ahmed`.
   - Dynamic typewriter effect cycling through roles:
     - *IT Student @ Dept. of Information Technology*
     - *Aspiring Software Engineer*
     - *Web Development Enthusiast (HTML & CSS)*
     - *Java Developer*
     - *Problem Solver & Technology Builder*
   - Professional introduction focused on web development, Java, and software engineering.
   - CTA buttons ("Explore Projects", "Future Projects", "Get In Touch").
   - Supplied profile portrait framed by animated orbital rings, pointer tilt, and floating skill badges.
   - Lightweight interactive 3D-style background that respects reduced-motion preferences.

3. **About Me Section**:
   - Comprehensive narrative on studying in the Department of Information Technology.
   - Highlighting dual passion for Web Development and Software Engineering.
   - Academic milestones, core competencies, and department achievements.

4. **Skills Section**:
   - Dedicated skill cards emphasizing:
     - **HTML5**: Semantic tags, web standards, accessibility.
     - **CSS3**: Flexbox, CSS Grid, media queries, animations, CSS variables.
     - **Java**: Object-Oriented Programming (OOP), inheritance, collections, robust architecture.
   - Animated progress bars triggered by `IntersectionObserver`.

5. **My Projects Section**:
   - 4 selected projects:
     1. Campus Network Traffic Analyzer (Python)
     2. Student Portal & Course Dashboard (HTML5, CSS3, JavaScript)
     3. Cloud Infrastructure Auto-Backup Tool (Python)
     4. Java Order Processing Engine (Java, HTML/CSS)
   - Filter buttons (`All`, `Web Applications`, `Systems & Security`, `Cloud & DevOps`).
   - Deep-dive detail modal dialog with architecture bullet points and code links.

6. **Future Projects & Engineering Roadmap (New Section)**:
   - Dedicated forward-looking roadmap section with vector illustration.
   - Planned projects currently in research, architecture design, and active prototyping:
     1. **Enterprise Campus Academic Suite** *(Java, HTML5, CSS3, MySQL) - 65% in prototyping*
     2. **Intelligent Code Review & Study Assistant** *(Python, HTML5, CSS3, REST API) - 40% in architecture*
     3. **Modular IT Content Platform & Tech Blog** *(HTML5, CSS3 Flexbox, Python) - 30% in wireframing*

7. **Contact Section**:
   - Direct contact cards (Email with 1-click clipboard copy, Department of Information Technology info, Core Interests, GitHub).
   - Interactive contact form with client-side validation, loading spinner state, and success alerts.

8. **Footer**:
   - Personalized copyright and quick links for Bonsa Ahmed.

---

## 🚀 How to Run the Website

### Supabase Setup
1. Run `supabase-setup.sql` in the Supabase SQL Editor to create the tables, row-level security policies, and initial portfolio data.
2. The Supabase project URL and publishable key are configured in `script.js`. Publishable keys are intended for browser use; never put a database password or secret/service-role key in frontend code.
3. Serve the site using one of the options below. If Supabase data is unavailable, the page keeps its built-in project content and reports the data-loading issue.

### Option 1: Direct Browser Opening (No Setup Required)
Double-click `index.html` or right-click `index.html` -> **Open with** -> **Google Chrome** / **Microsoft Edge** / **Firefox**.

### Option 2: VS Code Live Server
Open this folder in VS Code, right-click `index.html`, and select **Open with Live Server**.

### Option 3: Local Python Server
Run the following command inside this folder in PowerShell or Command Prompt:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in your web browser.
