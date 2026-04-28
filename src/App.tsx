import { CognitiveProvider } from './lib/CognitiveProvider';
import { AuthProvider } from './components/AuthContext';
import MainContent from './MainContent';

export default function App() {
  return (
    <AuthProvider>
      <CognitiveProvider>
        <MainContent />
      </CognitiveProvider>
    </AuthProvider>
  );
}
