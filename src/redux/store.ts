import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import selectedFilesReducer from "./selectedFilesSlice";
export const store = configureStore({
  reducer: {
    auth: authReducer,
    selectedFiles: selectedFilesReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ["selectedFiles/addFiles", "selectedFiles/updateFile", "selectedFiles/removeFile"],
        ignoredPaths: ["selectedFiles.files"],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
