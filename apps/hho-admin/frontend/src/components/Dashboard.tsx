import AnnouncementManager from './AnnouncementManager';
import CampaignManager from './CampaignManager';
import FundraiserManager from './FundraiserManager';
import ImageManager from './ImageManager';

interface DashboardProps {
  token: string | null;
  setToken: (token: string | null) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ token, setToken }) => {
  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-red-600 text-white p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">HHO Admin Dashboard</h1>
        <button
          onClick={handleLogout}
          className="bg-white text-red-600 px-4 py-2 rounded hover:bg-gray-100 transition"
        >
          Logout
        </button>
      </header>
{token && (
    <>
      <AnnouncementManager token={token} />
      <CampaignManager token={token} />
      <FundraiserManager token={token} />
      <ImageManager token={token} />
    </>
  )}
    </div>
  );
};

export default Dashboard;