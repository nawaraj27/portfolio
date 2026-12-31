/** Everything the site says about Nawaraj lives here. Edit this file to update the portfolio. */
export const person = {
  first: 'Nawaraj', last: 'Gautam', title: 'Full-Stack and AI Developer', location: 'Bhaktapur, Nepal',
  email: 'gautamnavraj61@gmail.com', github: 'https://github.com/nawaraj27', githubLabel: 'github.com/nawaraj27',
}

export const about = [
  'I am a full-stack developer working with Python, Django, FastAPI, Go and modern frontend technologies. I build web applications, AI-powered tools, APIs, payment integrations and production deployments.',
  'I have experience developing live business websites and AI projects involving CV analysis, job matching and invoice extraction.',
]

export const skills = [
  { name: 'Languages', items: ['Python', 'Go', 'JavaScript', 'SQL', 'HTML5', 'CSS3'] },
  { name: 'Backend', items: ['Django', 'Django REST Framework', 'FastAPI', 'Celery', 'Redis', 'JWT'] },
  { name: 'Frontend', items: ['React', 'Tailwind CSS', 'Bootstrap', 'jQuery', 'HTMX'] },
  { name: 'AI and ML', items: ['AI agents', 'Gemini API', 'Claude', 'ChatGPT API', 'Vector search', 'Prompt engineering', 'PyTorch', 'Pandas'] },
  { name: 'Databases', items: ['PostgreSQL', 'MySQL', 'SQLite'] },
  { name: 'Payments', items: ['eSewa', 'Khalti', 'Paytm', 'HMAC callback verification'] },
  { name: 'Tools', items: ['Docker', 'Git', 'GitHub', 'cPanel'] },
]

export const projects = [
  { id: 'careerai', name: 'CareerAI', kind: 'CV recommendation system', summary: 'Reads a CV, matches it to jobs and helps prepare for the interview.',
    features: ['CV analysis', 'Job matching', 'Interview preparation', 'Vector search', 'Celery and Redis'], url: 'https://github.com/nawaraj27/job-to-you-' },
  { id: 'skill-analyzer', name: 'AI Skill Analyzer', kind: 'CV scoring and job ranking', summary: 'Scores CVs with AI, ranks jobs and writes interview questions.',
    features: ['AI-powered CV scoring', 'Job ranking', 'Interview question generation', 'Django REST and React'], url: 'https://github.com/nawaraj27/job-recommendation-system' },
  { id: 'invoice-extractor', name: 'Invoice Data Extractor', kind: 'Photo to structured data', summary: 'Turns a photo of an invoice into data you can analyse and export.',
    features: ['Invoice photo extraction', 'Structured data', 'Analytics', 'Excel export'], url: 'https://github.com/nawaraj27/paddleocr-' },
]

export const sites = [
  { name: 'Studio Laxmi', url: 'https://studiolaxmi.com' },
  { name: 'Wedding Click Nepal', url: 'https://weddingclicknepal.com' },
  { name: 'Nilkantha Offset Press', url: 'https://nilkanthapress.com' },
  { name: 'V.S. International College', url: 'https://vsic.edu.np' },
]

export const experience = {
  role: 'Data Analysis Intern', company: 'RPP', duration: '3 months',
  points: ['Cleaned and validated datasets using Python and Pandas.', 'Analysed patterns and trends.', 'Prepared data summaries and visualizations.'],
}

export const education = { degree: 'Bachelor of Computer Applications (BCA)', school: 'V.S. International College', place: 'Minbhawan, Kathmandu', years: '2024–Present' }

export const nav = [
  { id: 'about', label: 'About' }, { id: 'skills', label: 'Skills' }, { id: 'projects', label: 'Projects' }, { id: 'websites', label: 'Websites' },
  { id: 'experience', label: 'Experience' }, { id: 'education', label: 'Education' }, { id: 'contact', label: 'Contact' },
]
