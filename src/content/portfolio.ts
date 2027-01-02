/** Everything the site says about Nawaraj lives here. Edit this file to update the portfolio. */
export const person = {
  first: 'Nawaraj', last: 'Gautam', title: 'Full-Stack and AI Developer', location: 'Bhaktapur, Nepal',
  email: 'gautamnavraj61@gmail.com', github: 'https://github.com/nawaraj27', githubLabel: 'github.com/nawaraj27',
  phone: '+977 9864298008', tel: 'tel:+9779864298008', whatsapp: 'https://wa.me/9779864298008',
}

export const about = [
  'I am Nawaraj Gautam, a full-stack web and software developer from Nepal, working with Python, Django, FastAPI, Go and modern frontend technologies. I build web applications, AI-powered tools, APIs, payment integrations and production deployments.',
  'I have experience developing live business websites and AI projects involving CV analysis, job matching and invoice extraction.',
]

export const agents = {
  intro: 'I build AI agents that plan a task, look up what they need, call tools and check their own work before they answer.',
  groups: [
    { name: 'Agents', items: ['AI agent development', 'Multi-agent systems', 'Tool calling and function execution', 'Workflow automation'] },
    { name: 'Knowledge', items: ['Retrieval-Augmented Generation (RAG)', 'Vector search', 'Prompt engineering'] },
    { name: 'Models', items: ['Gemini API', 'ChatGPT API', 'Claude and AI-assisted development', 'LLM integrations'] },
    { name: 'Built with', items: ['Python-based AI applications'] },
  ],
}

/** The walkthrough in the AI agents section. It is scripted and uses sample data; no model runs in the visitor's browser. */
export type AgentNode = 'ask' | 'plan' | 'search' | 'tool' | 'check' | 'answer'
export const agentNodes: { id: AgentNode; name: string; role: string }[] = [
  { id: 'ask', name: 'Request', role: 'What you want' }, { id: 'plan', name: 'Planner', role: 'LLM splits the task' }, { id: 'search', name: 'Retriever', role: 'Vector search and RAG' },
  { id: 'tool', name: 'Tools', role: 'Function calls' }, { id: 'check', name: 'Reviewer', role: 'LLM checks the result' }, { id: 'answer', name: 'Answer', role: 'Sent back to you' },
]
export const agentDemos: { id: string; name: string; steps: { at: AgentNode; says: string; code?: string }[] }[] = [
  { id: 'match', name: 'Match a CV to jobs', steps: [
    { at: 'ask', says: '“Which of these jobs suit my CV?”' }, { at: 'plan', says: 'Read the CV, find similar jobs, rank them, then explain why.' },
    { at: 'search', says: 'Compares the CV with job descriptions by meaning.', code: 'vector_search(cv_embedding, top_k=3)' }, { at: 'tool', says: 'Scores each job against the skills it asks for.', code: 'score_match(cv, job_id=2)' },
    { at: 'check', says: 'Every reason must point to a line in the CV. One does not, so it goes back.' }, { at: 'plan', says: 'Drops the weak reason and asks for a new score.' }, { at: 'tool', says: 'Scores the job again with the evidence that is left.', code: 'score_match(cv, job_id=2, strict=True)' },
    { at: 'check', says: 'All reasons are backed by the CV.' }, { at: 'answer', says: 'Three ranked jobs, each with the reasons it fits.' } ] },
  { id: 'invoice', name: 'Read an invoice photo', steps: [
    { at: 'ask', says: '“Turn this invoice photo into a spreadsheet.”' }, { at: 'plan', says: 'Read the text, name the fields, check the sums, then export.' },
    { at: 'tool', says: 'Reads the text in the photo.', code: 'run_ocr("invoice.jpg")' }, { at: 'search', says: 'Finds the layout of similar invoices to name the fields.', code: 'find_similar(layout, top_k=2)' },
    { at: 'check', says: 'Line items add up to the total.' }, { at: 'tool', says: 'Writes the checked rows to a file.', code: 'export_excel(rows)' }, { at: 'answer', says: 'A spreadsheet that is ready to use.' } ] },
  { id: 'interview', name: 'Prepare an interview', steps: [
    { at: 'ask', says: '“Help me practise for this job.”' }, { at: 'plan', says: 'Hands work to two agents: one asks questions, one gives feedback.' },
    { at: 'search', says: 'Finds what the job and the CV have in common.', code: 'retrieve(job, cv, top_k=5)' }, { at: 'tool', says: 'The interviewer agent writes the questions.', code: 'interviewer.ask(topics)' },
    { at: 'check', says: 'The coach agent removes questions the CV cannot support.' }, { at: 'answer', says: 'A short practice interview with feedback.' } ] },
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

/** repo is the repository's name on GitHub. File counts, languages and dates come from github.json. Every point below was read from the code itself. */
export const projects = [
  { id: 'careerai', repo: 'job-to-you-', name: 'CareerAI', kind: 'CV recommendation system', summary: 'Reads a CV, matches it to jobs and helps prepare for the interview.',
    flow: ['CV', 'Match', 'Prepare'], stack: ['Django', 'PostgreSQL', 'Vector search', 'Celery', 'Redis', 'HTMX', 'Tailwind CSS'],
    points: ['Match scores are plain arithmetic, so a candidate can see exactly why a job fits.', 'Uploaded files are identified by their bytes, never by their name.', 'Every AI call passes one pipeline with a quota, a cache and a fallback.'] },
  { id: 'skill-analyzer', repo: 'job-recommendation-system', name: 'AI Skill Analyzer', kind: 'CV scoring and job ranking', summary: 'Scores CVs with AI, ranks jobs and writes interview questions.',
    flow: ['CV', 'Score', 'Rank'], stack: ['Django REST Framework', 'React', 'Gemini API', 'Celery', 'PostgreSQL'],
    points: ['Reads PDF and Word CVs in the background, so nobody waits on an upload.', 'Falls back to simple rules when no AI key is set, so it always runs.', 'Separate permissions for admins and approved company members.'] },
  { id: 'invoice-extractor', repo: 'paddleocr-', name: 'Invoice Data Extractor', kind: 'Photo to structured data', summary: 'Turns a photo of an invoice into data you can analyse and export.',
    flow: ['Photo', 'Data', 'Excel'], stack: ['Django REST Framework', 'Gemini API', 'Celery', 'Redis', 'Three.js'],
    points: ['Reads invoices in Nepali and English.', 'Accepts an AI answer only after checking it against a fixed schema.', 'Exports to CSV, Excel and JSON, with an analytics dashboard.'] },
]

/** How CareerAI weighs a match. Copied from apps/matching/scoring.py in its repository. */
export const matchWeights = { skills: 50, experience: 20, domain: 10, location: 8, salary: 7, recency: 5 }

export const sites = [
  { place: 'studio', what: 'Photography studio', name: 'Studio Laxmi', url: 'https://studiolaxmi.com' },
  { place: 'wedding', what: 'Wedding photography', name: 'Wedding Click Nepal', url: 'https://weddingclicknepal.com' },
  { place: 'press', what: 'Printing press', name: 'Nilkantha Offset Press', url: 'https://nilkanthapress.com' },
  { place: 'college', what: 'College', name: 'V.S. International College', url: 'https://vsic.edu.np' },
]

export const experience = {
  role: 'Data Analysis Intern', company: 'RPP', duration: '3 months',
  points: ['Cleaned and validated datasets using Python and Pandas.', 'Analysed patterns and trends.', 'Prepared data summaries and visualizations.'],
}

export const education = { degree: 'Bachelor of Computer Applications (BCA)', school: 'V.S. International College', place: 'Minbhawan, Kathmandu', years: 'Completed 2026' }

export const nav = [
  { id: 'about', label: 'About' }, { id: 'agents', label: 'AI agents' }, { id: 'skills', label: 'Skills' }, { id: 'projects', label: 'Projects' }, { id: 'websites', label: 'Websites' },
  { id: 'experience', label: 'Experience' }, { id: 'education', label: 'Education' }, { id: 'contact', label: 'Contact' },
]
