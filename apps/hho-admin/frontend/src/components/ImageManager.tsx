import { useState, useEffect } from 'react';
import axios from 'axios';
import toast, { Toaster } from 'react-hot-toast';
import imageCompression from 'browser-image-compression';

interface Image {
  _id: string;
  title: string;
  url: string;
  width: number;
  height: number;
  downloadUrl: string;
  cloudinaryPublicId: string;
}

interface ImageManagerProps {
  token: string | null;
}

interface UploadProgress {
  [fileName: string]: number;
}

interface FailedUpload {
  file: File;
  attempts: number;
}

const ImageManager: React.FC<ImageManagerProps> = ({ token }) => {
  const [images, setImages] = useState<Image[]>([]);
  const [newImages, setNewImages] = useState({
    title: '',
    width: 400,
    height: 300,
    files: [] as File[],
  });
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({});
  const [failedUploads, setFailedUploads] = useState<FailedUpload[]>([]);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/admin/images', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setImages(response.data);
      } catch (err) {
        console.error('Failed to fetch images:', err);
        toast.error('Failed to fetch images');
      }
    };
    fetchImages();
  }, [token]);

  useEffect(() => {
    if (newImages.files.length > 0) {
      const urls = newImages.files.map(file => URL.createObjectURL(file));
      setPreviewUrls(urls);
      return () => urls.forEach(url => URL.revokeObjectURL(url));
    } else {
      setPreviewUrls([]);
    }
  }, [newImages.files]);

  const compressImage = async (file: File): Promise<File> => {
    try {
      const options = {
        maxSizeMB: 1, // Max file size: 1MB
        maxWidthOrHeight: 1920, // Max dimension
        useWebWorker: true, // Offload to web worker for performance
      };
      const compressedFile = await imageCompression(file, options);
      return compressedFile;
    } catch (err) {
      console.error('Image compression failed:', err);
      toast.error(`Failed to compress ${file.name}`);
      return file; // Fallback to original file if compression fails
    }
  };

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const uploadToCloudinary = async (file: File, attempt: number = 1): Promise<any> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'hho_unsigned');
    formData.append('folder', 'hho/images');
    formData.append('quality', 'auto'); // Optimize quality
    formData.append('fetch_format', 'auto'); // Optimize format (e.g., WebP if supported)

    try {
      const response = await axios.post('https://api.cloudinary.com/v1_1/dy2fjgt46/image/upload', formData, {
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setUploadProgress(prev => ({ ...prev, [file.name]: percentCompleted }));
        },
      });
      return response.data;
    } catch (err) {
      if (attempt < 3) {
        toast.error(`Upload failed for ${file.name}. Retrying (${attempt + 1}/3)...`);
        await delay(500); // Short delay to avoid server overload
        return uploadToCloudinary(file, attempt + 1);
      }
      throw err;
    }
  };

  const handleAddOrUpdateImages = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setUploading(true);
    setFailedUploads([]);
    setUploadProgress({});

    try {
      if (editingId) {
        const imageData = {
          title: newImages.title || images.find(img => img._id === editingId)?.title || 'Untitled',
          width: newImages.width,
          height: newImages.height,
          url: images.find(img => img._id === editingId)?.url,
          downloadUrl: images.find(img => img._id === editingId)?.downloadUrl,
          cloudinaryPublicId: images.find(img => img._id === editingId)?.cloudinaryPublicId,
        };
        const response = await axios.put(`http://localhost:5000/api/admin/images/${editingId}`, imageData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setImages(images.map(img => (img._id === editingId ? response.data : img)));
        setEditingId(null);
        toast.success('Image metadata updated successfully!');
      } else {
        // Compress and upload all images to Cloudinary concurrently
        const compressedFiles = await Promise.all(newImages.files.map(file => compressImage(file)));
        const uploadedImages = [];
        const newFailedUploads: FailedUpload[] = [];

        const uploadPromises = compressedFiles.map(async (file, index) => {
          try {
            const cloudinaryResult = await uploadToCloudinary(file);
            return {
              title: newImages.title || newImages.files[index].name, // Use original file name
              width: newImages.width,
              height: newImages.height,
              url: cloudinaryResult.secure_url,
              downloadUrl: cloudinaryResult.secure_url.replace(/\/upload\//, '/upload/fl_attachment/'),
              cloudinaryPublicId: cloudinaryResult.public_id,
            };
          } catch (err) {
            newFailedUploads.push({ file: newImages.files[index], attempts: 3 });
            toast.error(`Failed to upload ${newImages.files[index].name} after 3 attempts`);
            return null;
          }
        });

        const results = await Promise.all(uploadPromises);
        uploadedImages.push(...results.filter((result): result is NonNullable<typeof results[0]> => result !== null));

        setFailedUploads(newFailedUploads);

        if (uploadedImages.length > 0) {
          // Send single API call to store all successful images
          const response = await axios.post('http://localhost:5000/api/admin/images/bulk', { images: uploadedImages }, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setImages(prev => [...prev, ...response.data]);
          toast.success(`Successfully uploaded ${uploadedImages.length} image${uploadedImages.length > 1 ? 's' : ''}!`);
        }

        if (newFailedUploads.length > 0) {
          toast.error(`${newFailedUploads.length} image${newFailedUploads.length > 1 ? 's' : ''} failed to upload. You can retry below.`);
        }
      }
      setNewImages({ title: '', width: 400, height: 300, files: [] });
      setPreviewUrls([]);
    } catch (err: any) {
      console.error('Image upload error:', err);
      toast.error('Failed to save images to backend: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleRetryFailed = async (file: File) => {
    setUploading(true);
    try {
      const compressedFile = await compressImage(file);
      const cloudinaryResult = await uploadToCloudinary(compressedFile);
      const imageData = {
        title: newImages.title || file.name,
        width: newImages.width,
        height: newImages.height,
        url: cloudinaryResult.secure_url,
        downloadUrl: cloudinaryResult.secure_url.replace(/\/upload\//, '/upload/fl_attachment/'),
        cloudinaryPublicId: cloudinaryResult.public_id,
      };

      const response = await axios.post('http://localhost:5000/api/admin/images/bulk', { images: [imageData] }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setImages(prev => [...prev, ...response.data]);
      setFailedUploads(prev => prev.filter(f => f.file.name !== file.name));
      setUploadProgress(prev => ({ ...prev, [file.name]: 100 }));
      toast.success(`Successfully uploaded ${file.name}!`);
    } catch (err: any) {
      console.error('Retry upload error:', err);
      setFailedUploads(prev => prev.map(f => f.file.name === file.name ? { ...f, attempts: 3 } : f));
      toast.error(`Failed to retry ${file.name} after 3 attempts`);
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (img: Image) => {
    setNewImages({ title: img.title, width: img.width, height: img.height, files: [] });
    setEditingId(img._id);
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await axios.delete(`http://localhost:5000/api/admin/images/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setImages(images.filter(img => img._id !== id));
      toast.success('Image deleted successfully!');
    } catch (err: any) {
      console.error('Failed to delete image:', err);
      toast.error('Failed to delete image: ' + err.message);
    } finally {
      setDeleting(null);
    }
  };

  const totalProgress = newImages.files.length > 0
    ? Object.values(uploadProgress).reduce((sum, progress) => sum + (progress || 0), 0) / newImages.files.length
    : 0;

  return (
    <section className="mb-8 p-6 bg-gray-100 rounded-lg shadow-md">
      <Toaster position="top-right" toastOptions={{ duration: 5000 }} />
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Manage Images</h2>
      <div className="mb-4 flex flex-wrap gap-4">
        <input
          type="text"
          placeholder="Title (optional, defaults to file name)"
          value={newImages.title}
          onChange={e => setNewImages({ ...newImages, title: e.target.value })}
          className="p-2 border rounded flex-1 min-w-[200px] focus:outline-none focus:ring-2 focus:ring-red-600"
        />
        <input
          type="number"
          placeholder="Width"
          value={newImages.width}
          onChange={e => setNewImages({ ...newImages, width: parseInt(e.target.value) })}
          className="p-2 border rounded w-24 focus:outline-none focus:ring-2 focus:ring-red-600"
        />
        <input
          type="number"
          placeholder="Height"
          value={newImages.height}
          onChange={e => setNewImages({ ...newImages, height: parseInt(e.target.value) })}
          className="p-2 border rounded w-24 focus:outline-none focus:ring-2 focus:ring-red-600"
        />
        {!editingId && (
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={e => setNewImages({ ...newImages, files: e.target.files ? Array.from(e.target.files) : [] })}
            className="p-2 border rounded flex-1 min-w-[200px] bg-white"
            required
          />
        )}
        <button
          onClick={handleAddOrUpdateImages}
          className="bg-red-600 text-white p-2 rounded hover:bg-red-700 transition disabled:bg-gray-400"
          disabled={uploading}
        >
          {uploading ? 'Uploading...' : editingId ? 'Update Metadata' : 'Upload Images'}
        </button>
      </div>

      {newImages.files.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2 text-gray-700">Upload Progress</h3>
          <div className="mb-4">
            <div className="w-full bg-gray-200 rounded-full h-4">
              <div
                className="bg-green-600 h-4 rounded-full transition-all duration-300"
                style={{ width: `${totalProgress}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 mt-1">Overall Progress: {Math.round(totalProgress)}%</p>
          </div>
          {newImages.files.map((file, index) => (
            <div key={index} className="mb-2">
              <p className="text-sm text-gray-700">{file.name}</p>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress[file.name] || 0}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-600 mt-1">{uploadProgress[file.name] || 0}%</p>
            </div>
          ))}
        </div>
      )}

      {failedUploads.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2 text-red-600">Failed Uploads</h3>
          {failedUploads.map(({ file }, index) => (
            <div key={index} className="flex items-center gap-4 mb-2">
              <p className="text-sm text-gray-700">{file.name}</p>
              <button
                onClick={() => handleRetryFailed(file)}
                className="bg-yellow-600 text-white px-3 py-1 rounded hover:bg-yellow-700 transition disabled:bg-gray-400"
                disabled={uploading}
              >
                Retry
              </button>
            </div>
          ))}
        </div>
      )}

      {previewUrls.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2 text-gray-700">Preview</h3>
          <div className="flex flex-wrap gap-4">
            {previewUrls.map((url, index) => (
              <img key={index} src={url} alt={`Preview ${index}`} className="w-24 h-24 object-cover rounded shadow" />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {images.map(img => (
          <div key={img._id} className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition">
            <h3 className="font-bold text-gray-800 mb-2">{img.title}</h3>
            <img src={img.url} alt={img.title} className="w-32 h-24 object-cover rounded mb-2" />
            <p className="text-gray-600 text-sm">Dimensions: {img.width}x{img.height}</p>
            <p className="text-gray-600 text-sm">
              URL: <a href={img.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">View</a>
            </p>
            <p className="text-gray-600 text-sm">
              Download: <a href={img.downloadUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Download</a>
            </p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => handleEdit(img)}
                className="bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700 transition"
                disabled={deleting === img._id}
              >
                Edit
              </button>
              <button
                onClick={() => handleDelete(img._id)}
                className="bg-red-600 text-white px-4 py-1 rounded hover:bg-red-700 transition disabled:bg-gray-400"
                disabled={deleting === img._id}
              >
                {deleting === img._id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ImageManager;