import { useState, useEffect } from 'react';
import axios from 'axios';

interface Fundraiser {
  _id: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  stats?: Array<{ icon: string; title: string; value: string; color: string }>;
  ctaSection?: {
    title: string;
    description: string;
    buttons: Array<{ text: string; style: string }>;
  };
  buttons?: Array<{ text: string; icon: string }>;
}

interface FundraiserManagerProps {
  token: string | null;
}

const FundraiserManager: React.FC<FundraiserManagerProps> = ({ token }) => {
  const [fundraisers, setFundraisers] = useState<Fundraiser[]>([]);
  const [newFundraiser, setNewFundraiser] = useState<Fundraiser>({
    _id: '',
    title: '',
    description: '',
    targetAmount: 0,
    currentAmount: 0,
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchFundraisers = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/admin/fundraisers', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setFundraisers(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchFundraisers();
  }, [token]);

  const handleAddOrUpdateFundraiser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (editingId) {
        const response = await axios.put(`http://localhost:5000/api/admin/fundraisers/${editingId}`, newFundraiser, config);
        setFundraisers(fundraisers.map((fund) => (fund._id === editingId ? response.data : fund)));
        setEditingId(null);
      } else {
        const response = await axios.post('http://localhost:5000/api/admin/fundraisers', newFundraiser, config);
        setFundraisers([...fundraisers, response.data]);
      }
      setNewFundraiser({ _id: '', title: '', description: '', targetAmount: 0, currentAmount: 0 });
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (fund: Fundraiser) => {
    setNewFundraiser(fund);
    setEditingId(fund._id);
  };

  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`http://localhost:5000/api/admin/fundraisers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFundraisers(fundraisers.filter((fund) => fund._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section className="mb-8">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Manage Fundraisers</h2>
      <form onSubmit={handleAddOrUpdateFundraiser} className="mb-4 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Title"
          value={newFundraiser.title}
          onChange={(e) => setNewFundraiser({ ...newFundraiser, title: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[150px]"
          required
        />
        <input
          type="text"
          placeholder="Description"
          value={newFundraiser.description}
          onChange={(e) => setNewFundraiser({ ...newFundraiser, description: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[150px]"
          required
        />
        <input
          type="number"
          placeholder="Target Amount"
          value={newFundraiser.targetAmount}
          onChange={(e) => setNewFundraiser({ ...newFundraiser, targetAmount: parseInt(e.target.value) })}
          className="p-2 border rounded flex-1 min-w-[100px]"
          required
        />
        <input
          type="number"
          placeholder="Current Amount"
          value={newFundraiser.currentAmount}
          onChange={(e) => setNewFundraiser({ ...newFundraiser, currentAmount: parseInt(e.target.value) })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        />
        <button type="submit" className="bg-red-600 text-white p-2 rounded hover:bg-red-700 transition">
          {editingId ? 'Update Fundraiser' : 'Add Fundraiser'}
        </button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fundraisers.map((fund) => (
          <div key={fund._id} className="bg-white p-4 rounded shadow">
            <h3 className="font-bold text-gray-800">{fund.title}</h3>
            <p className="text-gray-600">{fund.description}</p>
            <p className="text-gray-500">Target Amount: ₹{fund.targetAmount}</p>
            <p className="text-gray-500">Current Amount: ₹{fund.currentAmount}</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => handleEdit(fund)}
                className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(fund._id)}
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

export default FundraiserManager;