"""Website analysis tool — fetches and extracts structured content from a URL."""

import asyncio
import re
from urllib.parse import urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; AIEmployeeOS/1.0; +https://aieos-app.stylic.ai)",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

_MAX_PAGES = 15
_TIMEOUT   = 20


def _extract_text(soup: BeautifulSoup) -> str:
    for tag in soup(["script", "style", "noscript", "meta", "head"]):
        tag.decompose()
    return " ".join(soup.get_text(" ", strip=True).split())[:6000]


def _extract_links(soup: BeautifulSoup, base_url: str) -> list[str]:
    links = set()
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        full = urljoin(base_url, href)
        parsed = urlparse(full)
        base_parsed = urlparse(base_url)
        if parsed.netloc == base_parsed.netloc:
            links.add(parsed._replace(fragment="").geturl())
    return list(links)


def _extract_nav(soup: BeautifulSoup) -> list[str]:
    nav_items = []
    for nav in soup.find_all(["nav", "header"]):
        for a in nav.find_all("a"):
            text = a.get_text(strip=True)
            if text and len(text) < 60:
                nav_items.append(text)
    return list(dict.fromkeys(nav_items))[:30]


def _detect_dynamic(html: str) -> list[str]:
    indicators = []
    checks = {
        "React": r"react|__react|ReactDOM",
        "Vue": r"vue\.js|__vue|VueRouter",
        "Angular": r"angular\.js|ng-version|ng-app",
        "Next.js": r"_next/static|__NEXT_DATA__",
        "API calls": r"fetch\(|axios\.|XMLHttpRequest",
        "WebSocket": r"WebSocket|socket\.io",
        "Charts": r"chart\.js|d3\.js|highcharts|apexcharts",
        "Maps": r"google\.maps|leaflet|mapbox",
        "Auth": r"jwt|bearer|localStorage.*token|sessionStorage.*token",
        "i18n": r"i18n|intl\.|language.*switch",
    }
    for name, pattern in checks.items():
        if re.search(pattern, html, re.IGNORECASE):
            indicators.append(name)
    return indicators


def _extract_page_info(url: str, html: str) -> dict:
    soup = BeautifulSoup(html, "lxml")
    title = (soup.title.get_text(strip=True) if soup.title else "") or url
    headings = [h.get_text(strip=True) for h in soup.find_all(["h1", "h2", "h3"])[:20]]
    forms = []
    for form in soup.find_all("form"):
        inputs = [i.get("name", i.get("type", "field")) for i in form.find_all(["input", "select", "textarea"])]
        forms.append({"action": form.get("action", ""), "fields": inputs[:10]})
    ctas = [btn.get_text(strip=True) for btn in soup.find_all(["button", "a"])
            if btn.get_text(strip=True) and len(btn.get_text(strip=True)) < 40][:15]
    return {
        "url": url,
        "title": title,
        "headings": headings,
        "text_snippet": _extract_text(soup)[:1500],
        "forms": forms[:5],
        "ctas": list(dict.fromkeys(ctas)),
        "dynamic_indicators": _detect_dynamic(html),
        "nav_items": _extract_nav(soup),
    }


async def _fetch(client: httpx.AsyncClient, url: str) -> str | None:
    try:
        r = await client.get(url, headers=_HEADERS, timeout=_TIMEOUT, follow_redirects=True)
        if r.status_code == 200 and "text/html" in r.headers.get("content-type", ""):
            return r.text
    except Exception:
        pass
    return None


def _prioritize_pages(links: list[str], base_url: str) -> list[str]:
    priority_patterns = [
        r"/(about|product|service|solution|feature|price|pricing|contact|team|career|blog|docs|api)",
    ]
    priority, rest = [], []
    for link in links:
        path = urlparse(link).path.lower()
        if any(re.search(p, path) for p in priority_patterns):
            priority.append(link)
        else:
            rest.append(link)
    return (priority + rest)[:_MAX_PAGES]


async def analyze_website(url: str) -> dict:
    """Fetch and analyze a website. Returns structured content for LLM consumption."""
    if not url.startswith(("http://", "https://")):
        url = "https://" + url

    pages_data = []
    sitemap_urls: list[str] = []

    async with httpx.AsyncClient(timeout=_TIMEOUT, follow_redirects=True) as client:
        # 1. Homepage
        homepage_html = await _fetch(client, url)
        if not homepage_html:
            return {"error": f"Could not fetch {url}", "pages": []}

        homepage_info = _extract_page_info(url, homepage_html)
        pages_data.append(homepage_info)
        all_links = _extract_links(BeautifulSoup(homepage_html, "lxml"), url)

        # 2. Try sitemap
        for sitemap_path in ["/sitemap.xml", "/sitemap_index.xml"]:
            try:
                r = await client.get(urljoin(url, sitemap_path), headers=_HEADERS, timeout=10)
                if r.status_code == 200:
                    sm_soup = BeautifulSoup(r.text, "lxml-xml")
                    sitemap_urls = [loc.get_text(strip=True) for loc in sm_soup.find_all("loc")][:30]
                    break
            except Exception:
                pass

        # 3. Merge and prioritize pages to fetch
        combined = list(dict.fromkeys(all_links + sitemap_urls))
        to_fetch = _prioritize_pages(
            [u for u in combined if u != url],
            url,
        )[:_MAX_PAGES - 1]

        # 4. Fetch pages concurrently
        tasks = [_fetch(client, page_url) for page_url in to_fetch]
        results = await asyncio.gather(*tasks)
        for page_url, html in zip(to_fetch, results):
            if html:
                pages_data.append(_extract_page_info(page_url, html))

    return {
        "base_url": url,
        "total_pages_analyzed": len(pages_data),
        "sitemap_found": len(sitemap_urls) > 0,
        "sitemap_page_count": len(sitemap_urls),
        "pages": pages_data,
    }
