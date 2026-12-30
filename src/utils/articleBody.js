import DOMPurify from 'dompurify'
import { posts, postUrl } from '../data/posts'

function changeHeading(element, level) {
  const heading = document.createElement('h' + level)
  if (element.id) heading.id = element.id
  heading.append(...element.childNodes)
  element.replaceWith(heading)
}

function normalize(text) {
  return text
    .normalize('NFKC')
    .replace(/[\s\p{P}]/gu, '')
    .toLowerCase()
}

/** 兼容早期发布的独立 HTML 与 Markdown 片段，原始笔记保持不变。 */
export function articleBody(content, post) {
  const body = DOMPurify.sanitize(content, { RETURN_DOM: true })
  const intro = body.querySelector('.article-intro')
  const title = normalize(post.title)
  if (intro && [title, title + '学习笔记'].includes(normalize(intro.textContent))) {
    intro.remove()
  }
  const first = body.querySelector('h1')
  if (first && normalize(first.textContent) === title) first.remove()
  // 部分自动摘要直接截取了第一段，避免连读两次相同内容。
  if (
    intro?.nextElementSibling?.tagName === 'P' &&
    normalize(intro.textContent) === normalize(intro.nextElementSibling.textContent)
  ) {
    intro.remove()
  }
  for (const heading of body.querySelectorAll('h1')) changeHeading(heading, 2)

  for (const p of body.querySelectorAll('p')) {
    if (p.closest('pre, code') || p.firstChild?.nodeType !== Node.TEXT_NODE) continue
    const match = p.firstChild.data.match(/^\s*(#{4,6})[ \t]+/)
    if (match) {
      p.firstChild.deleteData(0, match[0].length)
      changeHeading(p, match[1].length)
    }
  }
  const date = body.querySelector('blockquote')
  if (date && normalize(date.textContent) === normalize('日期' + post.date)) {
    if (date.nextElementSibling?.tagName === 'HR') date.nextElementSibling.remove()
    date.remove()
  }
  // 导出的 Markdown 链接只在能匹配已发布笔记时转换为站内地址。
  for (const link of body.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href')
    if (!href.startsWith(import.meta.env.BASE_URL) || !href.endsWith('.md')) continue
    const file = href.split('/').pop().replace(/\.md$/, '.html')
    const target = posts.find(item => item.file === file)
    if (target) link.href = import.meta.env.BASE_URL + postUrl(target.id).slice(1)
  }
  for (const img of body.querySelectorAll('img')) {
    const src = img.getAttribute('src')
    if (src === '/myweb/images/icp-beian-passed.png' && post.id === 33) {
      const folder = encodeURIComponent(post.file.replace(/\.html$/, ''))
      img.setAttribute('src', '/uploads/notes/' + folder + '/icp-beian-passed.png')
    }
    if (src === '/myweb/img/2.png' && img.alt === 'Double Literals') {
      const types = document.createElement('samp')
      types.className = 'sample-output'
      types.textContent = 'int       7\ndouble    7D    7.    8.0    8.D    12.9867'
      img.replaceWith(types)
      continue
    }
    // 旧 Java 入门笔记的终端截图已丢失，用原示例的输出替代破图。
    if (
      src === '/myweb/img/1.jpg' &&
      img.alt === 'Java HelloWorld' &&
      body.textContent.includes('System.out.println("231");')
    ) {
      const output = document.createElement('samp')
      output.className = 'sample-output'
      output.textContent = '运行结果\nHello World!\n231'
      img.replaceWith(output)
      continue
    }
    img.loading = 'lazy'
    img.decoding = 'async'
  }
  return body.innerHTML
}
