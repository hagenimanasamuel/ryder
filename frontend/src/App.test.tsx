import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

describe('App foundation', () => {
  it('renders the Ryder wordmark', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByAltText('Ryder')).toBeInTheDocument();
  });
});
