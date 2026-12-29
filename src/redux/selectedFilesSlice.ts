import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { PrintConfig } from "../utils/calculatePrice";

export interface SelectedFile {
  id: string;
  file: File;
  pages: number;
  loading: boolean;
  printConfig: PrintConfig;
}

interface SelectedFilesState {
  files: SelectedFile[];
}

const initialState: SelectedFilesState = {
  files: [],
};

const selectedFilesSlice = createSlice({
  name: "selectedFiles",
  initialState,
  reducers: {
    addFiles: (state, action: PayloadAction<SelectedFile[]>) => {
      state.files.push(...action.payload);
    },

    updateFile: (
      state,
      action: PayloadAction<{
        file: File;
        pages: number;
        loading: boolean;
      }>,
    ) => {
      const selectedFile = state.files.find((item) => item.file === action.payload.file);

      if (selectedFile) {
        selectedFile.pages = action.payload.pages;
        selectedFile.loading = action.payload.loading;
      }
    },

    updateFilePrintConfig(
      state,
      action: PayloadAction<{
        id: string;
        updates: Partial<PrintConfig>;
      }>,
    ) {
      const selectedFile = state.files.find((item) => item.id === action.payload.id);

      if (selectedFile) {
        selectedFile.printConfig = {
          ...selectedFile.printConfig,
          ...action.payload.updates,
        };
      }
    },

    removeFile: (state, action: PayloadAction<File>) => {
      state.files = state.files.filter((item) => item.file !== action.payload);
    },

    clearFiles: (state) => {
      state.files = [];
    },
  },
});

export const { addFiles, updateFile, updateFilePrintConfig, removeFile, clearFiles } = selectedFilesSlice.actions;

export default selectedFilesSlice.reducer;
