import { render, screen } from '@testing-library/react';
import App from './app';

describe('App', () => {
  it('shows the workspace landing page', async () => {
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: /make what you know easier to find/i }),
    ).toBeTruthy();
  });
});
