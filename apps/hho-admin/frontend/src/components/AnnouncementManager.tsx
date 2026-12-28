import { useState, useEffect } from 'react';
import axios from 'axios';

interface Announcement {
  _id: string;
  title: string;
  message: string;
  time: string;
  location: string;
  priority: string;
}

interface AnnouncementManagerProps {
  token: string | null;
}

const AnnouncementManager: React.FC<AnnouncementManagerProps> = ({ token }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newAnnouncement, setNewAnnouncement] = useState<Announcement>({
    _id: '',
    title: '',
    message: '',
    time: '',
    location: '',
    priority: 'medium',
  });
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/admin/announcements', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAnnouncements(response.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchAnnouncements();
  }, [token]);

  const handleAddOrUpdateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };
      if (editingId) {
        const response = await axios.put(`http://localhost:5000/api/admin/announcements/${editingId}`, newAnnouncement, config);
        setAnnouncements(announcements.map((ann) => (ann._id === editingId ? response.data : ann)));
        setEditingId(null);
      } else {
        const response = await axios.post('http://localhost:5000/api/admin/announcements', newAnnouncement, config);
        setAnnouncements([...announcements, response.data]);
      }
      setNewAnnouncement({ _id: '', title: '', message: '', time: '', location: '', priority: 'medium' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (ann: Announcement) => {
    setNewAnnouncement(ann);
    setEditingId(ann._id);
  };

  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`http://localhost:5000/api/admin/announcements/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAnnouncements(announcements.filter((ann) => ann._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <section className="mb-8">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Manage Announcements</h2>
      <form onSubmit={handleAddOrUpdateAnnouncement} className="mb-4 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Title"
          value={newAnnouncement.title}
          onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[150px]"
          required
        />
        <input
          type="text"
          placeholder="Message"
          value={newAnnouncement.message}
          onChange={(e) => setNewAnnouncement({ ...newAnnouncement, message: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[150px]"
          required
        />
        <input
          type="text"
          placeholder="Time"
          value={newAnnouncement.time}
          onChange={(e) => setNewAnnouncement({ ...newAnnouncement, time: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        />
        <input
          type="text"
          placeholder="Location"
          value={newAnnouncement.location}
          onChange={(e) => setNewAnnouncement({ ...newAnnouncement, location: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        />
        <select
          value={newAnnouncement.priority}
          onChange={(e) => setNewAnnouncement({ ...newAnnouncement, priority: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[100px]"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button type="submit" className="bg-red-600 text-white p-2 rounded hover:bg-red-700 transition">
          {editingId ? 'Update Announcement' : 'Add Announcement'}
        </button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {announcements.map((ann) => (
          <div key={ann._id} className="bg-white p-4 rounded shadow">
            <h3 className="font-bold text-gray-800">{ann.title}</h3>
            <p className="text-gray-600">{ann.message}</p>
            <p className="text-gray-500">Time: {ann.time}</p>
            <p className="text-gray-500">Location: {ann.location}</p>
            <p className="text-gray-500">Priority: {ann.priority}</p>
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => handleEdit(ann)}
                className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(ann._id)}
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

export default AnnouncementManager;