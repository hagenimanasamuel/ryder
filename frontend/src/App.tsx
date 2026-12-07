import { AppLayout } from './layouts/AppLayout.tsx';
import { EmptyState } from './components/ui/EmptyState.tsx';
import { StatusBadge } from './components/ui/StatusBadge.tsx';

export default function App() {
  return (
    <AppLayout
      navSlot={
        <>
          <span className="font-medium text-white">Find a ride</span>
        </>
      }
      rightSlot={
        <StatusBadge tone="brand" className="border-white/30">
          Musanze, Rwanda
        </StatusBadge>
      }
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <EmptyState
          title="Ride discovery"
          description="Centralized Ryder brand tokens, typography, and layout shell are configured."
        />
      </div>
    </AppLayout>
  );
}
