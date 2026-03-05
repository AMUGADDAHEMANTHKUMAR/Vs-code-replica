import { useCallback } from 'react';
import JSZip from 'jszip';
import * as fileSystem from '@/lib/fileSystem';
import { useEditorStore } from '@/store/editorStore';

/**
 * Export all project files as a ZIP download
 */
export const useExportProject = () => {
  const { setStatus } = useEditorStore();

  const exportAsZip = useCallback(async () => {
    try {
      setStatus('Exporting project...', 'info');
      const files = await fileSystem.getAllFiles();
      const zip = new JSZip();

      for (const file of files) {
        // Remove leading slash for zip paths
        const zipPath = file.path.startsWith('/') ? file.path.slice(1) : file.path;
        zip.file(zipPath, file.content);
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `codecanvas-project-${Date.now()}.zip`;
      link.click();
      URL.revokeObjectURL(url);

      setStatus('Project exported!', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Export failed';
      setStatus(msg, 'error');
    }
  }, [setStatus]);

  return { exportAsZip };
};

/**
 * Import files from a FileList (drag-drop or file picker)
 */
export const useImportFiles = () => {
  const { setStatus, fetchFiles } = useEditorStore();

  const importFromFileList = useCallback(async (fileList: FileList) => {
    try {
      setStatus('Importing files...', 'info');
      let imported = 0;

      for (const file of Array.from(fileList)) {
        // Check if it's a ZIP file
        if (file.name.endsWith('.zip')) {
          const zip = await JSZip.loadAsync(file);
          const entries = Object.entries(zip.files);

          for (const [path, entry] of entries) {
            if (!entry.dir) {
              const content = await entry.async('text');
              await fileSystem.writeFile('/' + path, content);
              imported++;
            }
          }
        } else {
          // Single file import
          const content = await file.text();
          const path = file.webkitRelativePath || file.name;
          await fileSystem.writeFile('/' + path, content);
          imported++;
        }
      }

      await fetchFiles();
      setStatus(`Imported ${imported} file(s)`, 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Import failed';
      setStatus(msg, 'error');
    }
  }, [setStatus, fetchFiles]);

  return { importFromFileList };
};
