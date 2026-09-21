import AppRoutes from "@/routes/AppRoutes";
import { ThemeProvider } from "@/context/ThemeContext";
import OfflineIndicator from "@/components/layout/OfflineIndicator";

function App() {
  return (
    <ThemeProvider>
      <AppRoutes />
      <OfflineIndicator />
    </ThemeProvider>
  );
}

export default App;