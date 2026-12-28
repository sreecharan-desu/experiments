import { useState, useEffect } from 'react';
import axios from 'axios';

interface Campaign {
  _id: string;
  name: string;
  date: string;
  description: string;
  impact: string;
  status: string;
}

interface CampaignManagerProps {
  token: string | null;
}

const CampaignManager: React.FC<CampaignManagerProps> = ({ token }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [newCampaign, setNewCampaign] = useState<Campaign>({
    _id: '',
    name: '',
    date: '',
    description: '',
    impact: '',
    status: 'active',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/admin/campaigns', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setCampaigns(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCampaigns();
  }, [token]);

  const handleAddOrUpdateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (editingId) {
        const response = await axios.put(`http://localhost:5000/api/admin/campaigns/${editingId}`, newCampaign, config);
        setCampaigns(campaigns.map((camp) => (camp._id === editingId ? response.data : camp)));
        setEditingId(null);
      } else {
        const response = await axios.post('http://localhost:5000/api/admin/campaigns', newCampaign, config);
        setCampaigns([...campaigns, response.data]);
      }
      setNewCampaign({ _id: '', name: '', date: '', description: '', impact: '', status: 'active' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (camp: Campaign) => {
    setNewCampaign(camp);
    setEditingId(camp._id);
  };

  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`http://localhost:5000/api/admin/campaigns/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCampaigns(campaigns.filter((camp) => camp._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section className="mb-8">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Manage Campaigns</h2>
      <form onSubmit={handleAddOrUpdateCampaign} className="mb-4 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Name"
          value={newCampaign.name}
          onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[150px]"
          required
        />
        <input
          type="text"
          placeholder="Date"
          value={newCampaign.date}
          onChange={(e) => setNewCampaign({ ...newCampaign, date: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        />
        <input
          type="text"
          placeholder="Description"
          value={newCampaign.description}
          onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[150px]"
          required
        />
        <input
          type="text"
          placeholder="Impact"
          value={newCampaign.impact}
          onChange={(e) => setNewCampaign({ ...newCampaign, impact: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        />
        <select
          value={newCampaign.status}
          onChange={(e) => setNewCampaign({ ...newCampaign, status: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        >
          <option value="active">Active</option>
          <option value="completed">Completed</option>
        </select>
        <button type="submit" className="bg-red-600 text-white p-2 rounded hover:bg-red-700 transition">
          {editingId ? 'Update Campaign' : 'Add Campaign'}
        </button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {campaigns.map((camp) => (
          <div key={camp._id} className="bg-white p-4 rounded shadow">
            <h3 className="font-bold text-gray-800">{camp.name}</h3>
            <p className="text-gray-600">{camp.description}</p>
            <p className="text-gray-500">Date: {camp.date}</p>
            <p className="text-gray-500">Impact: {camp.impact}</p>
            <p className="text-gray-500">Status: {camp.status}</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => handleEdit(camp)}
                className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(camp._id)}
                className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CampaignManager;