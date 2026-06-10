/**
 * Plain text from note HTML (e.g. for search).
 */
export function extractPlainTextFromNoteHtml(html: string): string {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  return tempDiv.textContent || tempDiv.innerText || '';
}

/**
 * Best-effort HTML → Markdown for export (TipTap output).
 */
export function convertNoteHtmlToMarkdown(html: string): string {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  const processNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return '';
    }

    const element = node as HTMLElement;
    const children = Array.from(element.childNodes).map(processNode).join('');

    switch (element.tagName.toLowerCase()) {
      case 'p':
        return children + '\n\n';
      case 'br':
        return '\n';
      case 'strong':
      case 'b':
        return `**${children}**`;
      case 'em':
      case 'i':
        return `*${children}*`;
      case 'u':
      case 's':
        return `~~${children}~~`;
      case 'a': {
        const href = element.getAttribute('href');
        return href ? `[${children}](${href})` : children;
      }
      case 'h1':
        return `# ${children}\n\n`;
      case 'h2':
        return `## ${children}\n\n`;
      case 'h3':
        return `### ${children}\n\n`;
      case 'h4':
        return `#### ${children}\n\n`;
      case 'h5':
        return `##### ${children}\n\n`;
      case 'h6':
        return `###### ${children}\n\n`;
      case 'ul':
        if (element.classList.contains('task-list')) {
          return (
            Array.from(element.children)
              .map(li => processNode(li))
              .join('') + '\n'
          );
        }
        return (
          Array.from(element.children)
            .map(li => processNode(li))
            .join('') + '\n'
        );
      case 'ol':
        return (
          Array.from(element.children)
            .map((li, index) => {
              const content = processNode(li).replace(/^- /, '');
              return `${index + 1}. ${content}`;
            })
            .join('') + '\n'
        );
      case 'li':
        if (element.classList.contains('task-item')) {
          const checkbox = element.querySelector('input[type="checkbox"]');
          const taskItem = element as HTMLElement;
          const isChecked =
            checkbox?.hasAttribute('checked') ||
            taskItem.getAttribute('data-checked') === 'true';
          let textContent = '';
          for (const n of Array.from(element.childNodes)) {
            if (
              n.nodeType === Node.TEXT_NODE ||
              (n.nodeType === Node.ELEMENT_NODE &&
                (n as HTMLElement).tagName !== 'INPUT')
            ) {
              textContent += processNode(n);
            }
          }
          textContent = textContent.trim();
          return `- [${isChecked ? 'x' : ' '}] ${textContent}\n`;
        }
        return `- ${children.trim()}\n`;
      case 'code':
        return `\`${children}\``;
      case 'pre':
        return `\`\`\`\n${children}\n\`\`\`\n\n`;
      case 'blockquote':
        return (
          children
            .split('\n')
            .map(line => (line ? `> ${line}` : '>'))
            .join('\n') + '\n\n'
        );
      default:
        return children;
    }
  };

  return processNode(tempDiv).trim();
}
