"use client";

import { CldUploadWidget } from "next-cloudinary";
import Icon from "./Icon";

/** Uploads to Cloudinary; hidden when no Cloudinary account is configured. */
function PhotoUpload({ done, onUpload }: { done: boolean; onUpload: (info: any) => void }) {
  if (!process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) return null;
  return (
    <CldUploadWidget
      uploadPreset="school"
      onSuccess={(result, { widget }) => {
        onUpload(result.info);
        widget.close();
      }}
    >
      {({ open }) => (
        <button type="button" className="btn-quiet self-start" onClick={() => open()}>
          <Icon name="upload" />
          {done ? "Photo added" : "Upload a photo"}
        </button>
      )}
    </CldUploadWidget>
  );
}

export default PhotoUpload;
