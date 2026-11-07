// selectedFilesSlice.ts

import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface SelectedFile {
  file: File;
  pages: number;
  loading: boolean;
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

    updateFile: (state, action: PayloadAction<{ file: File; pages: number; loading: boolean }>) => {
      const file = state.files.find((item) => item.file === action.payload.file);

      if (file) {
        file.pages = action.payload.pages;
        file.loading = action.payload.loading;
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

export const { addFiles, updateFile, removeFile, clearFiles } = selectedFilesSlice.actions;

export default selectedFilesSlice.reducer;
