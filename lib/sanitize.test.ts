import { sanitize, stripExternalLinks } from './sanitize';

const GETTY_LINK =
  "<a class='gie-single' href='https://www.gettyimages.com/detail/123'>Embed from Getty Images</a>";
const GETTY_BOOTSTRAP =
  '<script>window.gie=window.gie||function(c){(window.gie.q=window.gie.q||[]).push(c)};</script>';
const GETTY_LOADER =
  '<script src="https://embed-cdn.gettyimages.com/widgets.js" async charset="utf-8"></script>';
const GETTY_LOADER_PROTOCOL_RELATIVE =
  "<script src='//embed-cdn.gettyimages.com/widgets.js' charset='utf-8' async></script>";

describe('sanitize', () => {
  it('removes scripts and their contents by default', () => {
    const result = sanitize('<p>Safe</p><script>alert("xss")</script>');
    expect(result).toBe('<p>Safe</p>');
  });

  it('removes Getty scripts too unless the caller opts in', () => {
    const result = sanitize(`${GETTY_LINK}${GETTY_BOOTSTRAP}${GETTY_LOADER}`);
    expect(result).not.toContain('script');
    expect(result).toContain('Embed from Getty Images');
  });

  it('removes event handler attributes', () => {
    const result = sanitize('<img src="https://example.com/a.jpg" onerror="alert(1)">');
    expect(result).not.toContain('onerror');
    expect(result).toContain('src="https://example.com/a.jpg"');
  });

  it('removes javascript: links', () => {
    const result = sanitize('<a href="javascript:alert(1)">click</a>');
    expect(result).not.toContain('javascript:');
    expect(result).toContain('click');
  });

  it('removes iframes, styles and forms', () => {
    const result = sanitize(
      '<iframe src="https://evil.example"></iframe><style>body{}</style><form><input></form><p>ok</p>',
    );
    expect(result).toBe('<p>ok</p>');
  });

  it('keeps the markup WordPress posts use', () => {
    const html =
      '<figure class="wp-block-image size-large"><img src="https://blog.example.com/a.jpg" ' +
      'srcset="https://blog.example.com/a.jpg 1024w" sizes="(max-width: 1024px) 100vw, 1024px" ' +
      'alt="A view" width="1024" height="768" loading="lazy" decoding="async" class="wp-image-1" ' +
      'data-id="1"><figcaption class="wp-element-caption">Caption</figcaption></figure>' +
      '<p class="has-text-align-center" style="color: red">Text <strong>bold</strong> <em>em</em></p>' +
      '<video controls src="https://blog.example.com/v.mp4" width="640" height="360"></video>';
    const result = sanitize(html);
    for (const kept of [
      '<figure class="wp-block-image size-large">',
      'srcset="https://blog.example.com/a.jpg 1024w"',
      'sizes="(max-width: 1024px) 100vw, 1024px"',
      'loading="lazy"',
      'decoding="async"',
      'data-id="1"',
      '<figcaption class="wp-element-caption">Caption</figcaption>',
      'style="color:red"',
      '<strong>bold</strong>',
      '<video controls src="https://blog.example.com/v.mp4"',
    ]) {
      expect(result).toContain(kept);
    }
  });

  it('keeps protocol-relative and mailto links', () => {
    const html = '<a href="//example.com/x">a</a><a href="mailto:me@example.com">b</a>';
    expect(sanitize(html)).toBe(html);
  });

  describe('with allowEmbedScripts', () => {
    it('keeps the Getty bootstrap and loader scripts', () => {
      const result = sanitize(`${GETTY_LINK}${GETTY_BOOTSTRAP}${GETTY_LOADER}`, {
        allowEmbedScripts: true,
      });
      expect(result).toContain('window.gie');
      expect(result).toContain('src="https://embed-cdn.gettyimages.com/widgets.js"');
      expect(result).toContain('async');
      expect(result).toContain('charset="utf-8"');
    });

    it('keeps the protocol-relative Getty loader that WordPress embeds use', () => {
      const result = sanitize(GETTY_LOADER_PROTOCOL_RELATIVE, { allowEmbedScripts: true });
      expect(result).toContain('src="//embed-cdn.gettyimages.com/widgets.js"');
    });

    it('still removes scripts that are not Getty', () => {
      const result = sanitize(
        '<script async src="https://platform.twitter.com/widgets.js"></script>' +
          '<script>alert(1)</script>' +
          '<script src="https://embed-cdn.gettyimages.com.evil.example/x.js"></script>' +
          '<p>Text</p>',
        { allowEmbedScripts: true },
      );
      expect(result).toBe('<p>Text</p>');
    });

    it('removes an external script that also contains the Getty bootstrap text', () => {
      const result = sanitize('<script src="https://evil.example/x.js">window.gie</script>', {
        allowEmbedScripts: true,
      });
      expect(result).not.toContain('script');
    });
  });
});

describe('stripExternalLinks', () => {
  it('removes links to external sites and keeps the rest', () => {
    const result = stripExternalLinks('<p>Read <a href="https://example.com">more</a> here</p>');
    expect(result).toBe('<p>Read  here</p>');
  });
});
