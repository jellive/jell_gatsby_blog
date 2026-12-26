/**
 * Security utilities test suite
 *
 * Tests for HTML injection prevention and safe text extraction
 */

import {
  safeExtractText,
  safeExtractHeadingText,
  sanitizeId,
  safeTruncate,
} from '../security-utils'

describe('Security Utils', () => {
  describe('safeExtractText', () => {
    it('should extract plain text safely', () => {
      const result = safeExtractText('Hello World')
      expect(result).toBe('Hello World')
    })

    it('should remove script tags completely', () => {
      const maliciousInput = '<script>alert("xss")</script>Safe Text'
      const result = safeExtractText(maliciousInput)
      expect(result).toBe('Safe Text')
      expect(result).not.toContain('<script>')
      expect(result).not.toContain('alert')
    })

    it('should handle nested malicious content', () => {
      const maliciousInput =
        '<div><script>alert("xss")</script>Clean Text<img onerror="alert(1)" src="x"></div>'
      const result = safeExtractText(maliciousInput)
      expect(result).toBe('Clean Text')
      expect(result).not.toContain('<')
      expect(result).not.toContain('>')
      expect(result).not.toContain('onerror')
    })

    it('should handle malformed HTML safely', () => {
      const maliciousInput = '<script>alert("xss")<script>More text'
      // 닫히지 않은 script 태그 뒤는 전부 스크립트로 읽힌다.
      expect(safeExtractText(maliciousInput)).toBe('NO_TEXT')
    })

    it('should keep the text on both sides of a script', () => {
      expect(
        safeExtractText('<div>Text<script>alert("xss")</script>More</div>')
      ).toBe('TextMore')
    })

    it('should handle event handlers', () => {
      const maliciousInput = '<span onload="maliciousCode()">Good Text</span>'
      const result = safeExtractText(maliciousInput)
      expect(result).toBe('Good Text')
      expect(result).not.toContain('onload')
      expect(result).not.toContain('maliciousCode')
    })

    it('should handle empty or invalid input', () => {
      expect(safeExtractText('')).toBe('NO_TEXT')
      expect(safeExtractText(null as any)).toBe('NO_TEXT')
      expect(safeExtractText(undefined as any)).toBe('NO_TEXT')
    })

    it('should truncate long text properly', () => {
      const longText =
        'This is a very long text that should be truncated properly'
      expect(safeExtractText(longText, 20)).toBe('This is a very long...')
    })
  })

  describe('safeExtractHeadingText', () => {
    it('should extract text from valid heading', () => {
      const heading = '<h1 id="test">My Heading</h1>'
      const result = safeExtractHeadingText(heading)
      expect(result).toBe('My Heading')
    })

    it('should handle headings with nested elements safely', () => {
      const heading =
        '<h2 id="complex"><strong>Bold</strong> and <em>italic</em> text</h2>'
      const result = safeExtractHeadingText(heading)
      expect(result).toBe('Bold and italic text')
    })

    it('should prevent script injection in headings', () => {
      const maliciousHeading =
        '<h1 id="bad"><script>alert("xss")</script>Safe Title</h1>'
      const result = safeExtractHeadingText(maliciousHeading)
      expect(result).toBe('Safe Title')
      expect(result).not.toContain('script')
      expect(result).not.toContain('alert')
    })

    it('should handle malformed heading HTML', () => {
      const malformedHeading =
        '<h1 onclick="evil()">Title</h1><script>more evil</script>'
      const result = safeExtractHeadingText(malformedHeading)
      expect(result).toBe('Title')
      expect(result).not.toContain('onclick')
      expect(result).not.toContain('evil')
    })

    it('should handle headings without proper tags', () => {
      const noTagText = '>Just text content<'
      const result = safeExtractHeadingText(noTagText)
      expect(result).toBe('Just text content')
    })
  })

  describe('sanitizeId', () => {
    it('should return valid ID for clean input', () => {
      const result = sanitizeId('valid-id')
      expect(result).toBe('valid-id')
    })

    it('should sanitize malicious ID', () => {
      const maliciousId = 'test<script>alert(1)</script>'
      const result = sanitizeId(maliciousId)
      // Should remove dangerous content completely
      expect(result).toBe('test') // Only safe content remains
      expect(result).not.toContain('<')
      expect(result).not.toContain('>')
      expect(result).not.toContain('script')
      expect(result).not.toContain('alert')
    })

    it('should handle special characters in ID', () => {
      const specialId = 'test!@#$%^&*()id'
      const result = sanitizeId(specialId)
      expect(result).toBe('testid')
    })

    it('should handle empty or invalid ID', () => {
      expect(sanitizeId('')).toBe('NO_ID')
      expect(sanitizeId(null)).toBe('NO_ID')
      expect(sanitizeId(undefined)).toBe('NO_ID')
    })

    it('should preserve valid ID characters', () => {
      const validId = 'test-id_123.section'
      const result = sanitizeId(validId)
      expect(result).toBe('test-id_123.section')
    })
  })

  describe('safeTruncate', () => {
    it('should truncate long text at a word boundary near the limit', () => {
      expect(safeTruncate('Hello brave new world again', 20)).toBe(
        'Hello brave new...'
      )
    })

    it('should cut inside a word when the last space is too far back', () => {
      expect(safeTruncate('This is a long sentence', 20)).toBe(
        'This is a long sente...'
      )
    })

    it('should not truncate short text', () => {
      const text = 'Short text'
      const result = safeTruncate(text, 20)
      expect(result).toBe('Short text')
      expect(result).not.toContain('...')
    })

    it('should handle edge cases', () => {
      expect(safeTruncate('', 10)).toBe('')
      expect(safeTruncate(null as any, 10)).toBe('')
      expect(safeTruncate(undefined as any, 10)).toBe('')
    })
  })

  describe('XSS Attack Vectors', () => {
    const xssVectors = [
      '<script>alert("XSS")</script>',
      '<img src=x onerror=alert("XSS")>',
      'javascript:alert("XSS")',
      '<iframe src="javascript:alert(\'XSS\')"></iframe>',
      '<object data="javascript:alert(\'XSS\')"></object>',
      '<embed src="javascript:alert(\'XSS\')">',
      '<link rel="stylesheet" href="javascript:alert(\'XSS\')">',
      '<style>@import "javascript:alert(\'XSS\')"</style>',
      '<input type="image" src=x onerror=alert("XSS")>',
      '<body onload=alert("XSS")>',
      '<meta http-equiv="refresh" content="0;url=javascript:alert(\'XSS\')">',
      '<<SCRIPT>alert("XSS")//<</SCRIPT>',
      '<script>alert(String.fromCharCode(88,83,83))</script>',
    ]

    it.each(xssVectors)('should leave only the text after: %s', vector => {
      expect(safeExtractText(vector + 'Safe Text')).toBe('Safe Text')
    })

    it('should drop everything inside an unclosed svg', () => {
      expect(safeExtractText('<svg onload=alert("XSS")>Safe Text')).toBe(
        'NO_TEXT'
      )
    })

    it('should keep only stray quotes from a broken img tag', () => {
      expect(
        safeExtractText('<IMG """><SCRIPT>alert("XSS")</SCRIPT>">Safe Text')
      ).toBe('" Safe Text')
    })
  })

  describe('HTML Injection Attacks', () => {
    it('should prevent incomplete sanitization attacks', () => {
      // Test the specific pattern that CodeQL identified
      const nestedScript = '<scr<script>ipt>alert("XSS")</script>'
      expect(safeExtractText(nestedScript + 'Clean Text')).toBe(
        'ipt Clean Text'
      )
    })

    it('should handle deeply nested malicious content', () => {
      const deepNested =
        '<div><span><script>alert("XSS")</script>Good</span></div>'
      const result = safeExtractText(deepNested)

      expect(result).toBe('Good')
      expect(result).not.toContain('script')
    })

    it('should prevent attribute injection', () => {
      const attrInjection =
        '<div title="&quot; onmouseover=&quot;alert(1)&quot;">Text</div>'
      const result = safeExtractText(attrInjection)

      expect(result).toBe('Text')
      expect(result).not.toContain('onmouseover')
      expect(result).not.toContain('alert')
    })
  })
})
