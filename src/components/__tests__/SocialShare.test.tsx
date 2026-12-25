import React from 'react'
import { render, screen, within } from '@testing-library/react'
import SocialShare from '../SocialShare'

describe('SocialShare', () => {
  // A <button> inside a <button> is invalid HTML: the browser rewrites it, so
  // hydration fails and React renders the whole post again.
  it('renders each share target as one button', () => {
    render(<SocialShare url="https://example.com/post" title="Post" />)

    for (const name of [
      'email',
      'facebook',
      'twitter',
      'linkedin',
      'reddit',
      'pocket',
    ]) {
      const target = screen.getByTestId(`share-${name}`)
      expect(target.tagName).toBe('BUTTON')
      expect(within(target).queryByRole('button')).toBeNull()
    }
  })
})
