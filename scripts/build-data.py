"""Builds src/data/catalog.json from the free-for.dev README.

Usage: python3 scripts/build-data.py [path/to/README.md]
Fetch the README first:
  curl -sSL -o README.md https://raw.githubusercontent.com/ripienaar/free-for-dev/master/README.md
"""
import json, re, sys, subprocess, os, tempfile, datetime
from urllib.parse import urlparse

here = os.path.dirname(os.path.abspath(__file__))
readme = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'README.md')
raw = os.path.join(tempfile.gettempdir(), 'ffd_raw.json')
subprocess.run([sys.executable, '-I', os.path.join(here, 'parse_readme.py'), readme, raw], check=True, stdout=subprocess.DEVNULL)
cats = json.load(open(raw, encoding='utf-8'))

LOBES = [
  ('infra', 'Infrastructure', ['Major Cloud Providers','Cloud management solutions','IaaS','PaaS','BaaS','Web Hosting','CDN and Protection','DNS','Domain','Docker Related','Tunneling, WebRTC, Web Socket Servers and Other Routers','Managed Data Services','Storage and Media Processing','Remote Desktop Tools']),
  ('build', 'Build & Ship', ['Source Code Repos','CI and CD','Testing','Code Quality','Code Search and Browsing','Artifact Repos','Package Build System','IDE and Code Editing','Code Generation','Flutter Related and Building IOS Apps without Mac','Mobile App Distribution and Feedback','Low-code Platform']),
  ('ai', 'AI & Data', ['APIs, Data, and ML','Generative AI','Data Visualization on Maps','Search','Analytics, Events and Statistics','Visitor Session Recording','Screenshot APIs']),
  ('ops', 'Observe & Secure', ['Monitoring','Log Management','Crash and Exception Handling','Security and PKI','Authentication, Authorization, and User Management','Privacy Management','Feature Toggles Management Platforms','International Mobile Number Verification API and SDK']),
  ('comms', 'Talk & Transact', ['Email','Messaging and Streaming','Commenting Platforms','Forms','Payment and Billing Integration','Translation Management']),
  ('team', 'Collaborate & Create', ['Tools for Teams and Collaboration','Issue Tracking and Project Management','Management System','CMS','Design and UI','Font','Dev Blogging Sites']),
  ('learn', 'Learn & Explore', ['Education and Career Development','Miscellaneous','Other Free Resources']),
]
SHORT = {
  'Tunneling, WebRTC, Web Socket Servers and Other Routers': 'Tunneling & WebSockets',
  'Flutter Related and Building IOS Apps without Mac': 'Flutter & iOS without Mac',
  'International Mobile Number Verification API and SDK': 'Phone Verification',
  'Authentication, Authorization, and User Management': 'Auth & Users',
  'Feature Toggles Management Platforms': 'Feature Toggles',
  'Mobile App Distribution and Feedback': 'Mobile App Distribution',
  'Analytics, Events and Statistics': 'Analytics & Events',
  'Tools for Teams and Collaboration': 'Teams & Collaboration',
  'Issue Tracking and Project Management': 'Issues & Projects',
  'Education and Career Development': 'Education & Career',
  'Crash and Exception Handling': 'Crash Handling',
  'Storage and Media Processing': 'Storage & Media',
  'Payment and Billing Integration': 'Payments & Billing',
  'Data Visualization on Maps': 'Maps & Geo Viz',
  'Cloud management solutions': 'Cloud Management',
  'APIs, Data, and ML': 'APIs, Data & ML',
  'Code Search and Browsing': 'Code Search',
  'Managed Data Services': 'Managed Data',
}
# Related-category cross links (by full name)
LINKS = [
  ('CI and CD','Testing'),('CI and CD','Source Code Repos'),('CI and CD','Artifact Repos'),('CI and CD','Docker Related'),('CI and CD','Code Quality'),
  ('Testing','Code Quality'),('Source Code Repos','Code Search and Browsing'),('Source Code Repos','IDE and Code Editing'),('IDE and Code Editing','Code Generation'),
  ('Code Generation','Generative AI'),('Generative AI','APIs, Data, and ML'),('APIs, Data, and ML','Search'),('APIs, Data, and ML','Data Visualization on Maps'),
  ('Analytics, Events and Statistics','Visitor Session Recording'),('Analytics, Events and Statistics','Monitoring'),('Screenshot APIs','Testing'),
  ('Monitoring','Log Management'),('Monitoring','Crash and Exception Handling'),('Log Management','Crash and Exception Handling'),
  ('Security and PKI','Authentication, Authorization, and User Management'),('Security and PKI','CDN and Protection'),('Privacy Management','Security and PKI'),
  ('Authentication, Authorization, and User Management','BaaS'),('International Mobile Number Verification API and SDK','Authentication, Authorization, and User Management'),
  ('Feature Toggles Management Platforms','CI and CD'),('PaaS','Web Hosting'),('PaaS','IaaS'),('IaaS','Major Cloud Providers'),('Major Cloud Providers','Cloud management solutions'),
  ('BaaS','Managed Data Services'),('BaaS','Low-code Platform'),('Web Hosting','CDN and Protection'),('Web Hosting','DNS'),('DNS','Domain'),('Docker Related','PaaS'),
  ('Managed Data Services','Storage and Media Processing'),('Tunneling, WebRTC, Web Socket Servers and Other Routers','Messaging and Streaming'),('Remote Desktop Tools','Tunneling, WebRTC, Web Socket Servers and Other Routers'),
  ('Email','Messaging and Streaming'),('Email','Forms'),('Forms','Low-code Platform'),('Commenting Platforms','Dev Blogging Sites'),('Payment and Billing Integration','Forms'),
  ('Translation Management','CMS'),('CMS','Web Hosting'),('CMS','Dev Blogging Sites'),('Design and UI','Font'),('Design and UI','CMS'),
  ('Tools for Teams and Collaboration','Issue Tracking and Project Management'),('Issue Tracking and Project Management','Management System'),('Tools for Teams and Collaboration','Messaging and Streaming'),
  ('Flutter Related and Building IOS Apps without Mac','Mobile App Distribution and Feedback'),('Mobile App Distribution and Feedback','CI and CD'),('Package Build System','Artifact Repos'),
  ('Education and Career Development','Other Free Resources'),('Miscellaneous','Other Free Resources'),('Education and Career Development','Generative AI'),('Storage and Media Processing','CDN and Protection'),
]
TAG_RULES = [
  ('Open source', r'open[- ]source|\boss\b|foss'),
  ('AI', r'\bai\b|\bllm|gpt|machine learning|\bml\b|neural|inference|\bmodel'),
  ('Unlimited', r'unlimited'),
  ('Self-hostable', r'self[- ]host'),
  ('Students', r'student'),
  ('API', r'\bapi\b|\bapis\b|sdk'),
  ('No credit card', r'no credit card|without (a )?credit card'),
  ('Trial', r'\btrial\b'),
  ('Team-friendly', r'\bteam|\busers\b|members'),
  ('Database', r'database|postgres|mysql|redis|mongo|sql'),
]
lobe_of = {}
for li, (lid, lname, names) in enumerate(LOBES):
  for n in names: lobe_of[n] = li

def slug(s):
  return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', s.lower())).strip('-')
def anchor(s):  # GitHub heading anchor
  return re.sub(r'[^\w\- ]', '', s.lower()).replace(' ', '-')

out_cats = []
names = [c['name'] for c in cats]
missing = [n for n in names if n not in lobe_of]
if missing: print('WARN unassigned:', missing); [lobe_of.setdefault(n, len(LOBES) - 1) for n in missing]
for c in cats:
  svcs = []
  for s in c['services']:
    d = s['desc']; tags = [t for t, rx in TAG_RULES if re.search(rx, (s['name'] + ' ' + d).lower())]
    host = urlparse(s['url']).netloc.replace('www.', '')
    svcs.append({'n': s['name'], 'u': s['url'], 'h': host, 'd': d, 't': tags})
  out_cats.append({'id': slug(c['name']), 'name': c['name'], 'short': SHORT.get(c['name'], c['name']), 'lobe': lobe_of[c['name']], 'anchor': anchor(c['name']), 'services': svcs})
# order by lobe so lobes stay contiguous on the sphere
out_cats.sort(key=lambda c: (c['lobe'], names.index(c['name'])))
idx = {c['name']: i for i, c in enumerate(out_cats)}
links = []
for a, b in LINKS:
  if a in idx and b in idx: links.append([idx[a], idx[b]])
  else: print('WARN link skipped', a, b)
data = {'source': 'https://github.com/ripienaar/free-for-dev', 'updated': datetime.date.today().isoformat(), 'lobes': [{'id': l[0], 'name': l[1]} for l in LOBES], 'categories': out_cats, 'links': links}
dst = os.path.join(here, '..', 'src', 'data', 'catalog.json')
json.dump(data, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out_cats), 'categories,', sum(len(c['services']) for c in out_cats), 'services,', len(links), 'links ->', os.path.getsize(dst), 'bytes')
