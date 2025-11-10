import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Organization } from '../../services/organizationService';

interface OrganizationState {
  organizations: Organization[];
  primaryOrganization: Organization | null;
  loading: boolean;
  error: string | null;
}

const initialState: OrganizationState = {
  organizations: [],
  primaryOrganization: null,
  loading: false,
  error: null,
};

const organizationSlice = createSlice({
  name: 'organization',
  initialState,
  reducers: {
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
      state.error = null;
    },
    
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.loading = false;
    },
    
    setOrganizations: (state, action: PayloadAction<Organization[]>) => {
      state.organizations = action.payload;
      // Set the first organization as primary
      state.primaryOrganization = action.payload.length > 0 ? action.payload[0] : null;
      state.loading = false;
      state.error = null;
    },
    
    setPrimaryOrganization: (state, action: PayloadAction<Organization>) => {
      state.primaryOrganization = action.payload;
    },
    
    clearOrganizations: (state) => {
      state.organizations = [];
      state.primaryOrganization = null;
      state.loading = false;
      state.error = null;
    },
  },
});

export const {
  setLoading,
  setError,
  setOrganizations,
  setPrimaryOrganization,
  clearOrganizations,
} = organizationSlice.actions;

export default organizationSlice.reducer;