import { useState } from 'react';
import { Upload, Button } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import api from '@/config/api';

const ACCEPT_PRESETS = {
  image: 'image/*',
  video: 'video/*',
  audio: 'audio/*',
  pdf: '.pdf,application/pdf',
  media: 'image/*,video/*,audio/*,.pdf,application/pdf',
};

const FileUploader = ({
  onUploadSuccess,
  folder = 'uploads',
  accept = 'image',
  buttonText = 'Upload File',
}) => {
  const [loading, setLoading] = useState(false);
  const msg = window.__message;
  const acceptValue = ACCEPT_PRESETS[accept] || accept;

  const handleUpload = async (file) => {
    setLoading(true);

    try {
      const result = await api.uploadFile(file, folder);
      onUploadSuccess(result.url, result);
      msg?.success('File uploaded successfully!');
    } catch (error) {
      msg?.error('Upload failed: ' + error.message);
    } finally {
      setLoading(false);
    }

    return false;
  };

  return (
    <Upload beforeUpload={handleUpload} showUploadList={false} accept={acceptValue}>
      <Button icon={<UploadOutlined />} loading={loading}>
        {buttonText}
      </Button>
    </Upload>
  );
};

export default FileUploader;
