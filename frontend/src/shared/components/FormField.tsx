import type { ReactNode } from 'react';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import InputLabel from '@mui/material/InputLabel';
import type { SelectProps, TextFieldProps } from '@mui/material';

interface FieldShellProps {
  id: string;
  label: string;
  errorText?: string;
  helperText?: string;
  children: ReactNode;
  fullWidth?: boolean;
}

export function FieldShell({ id, label, errorText, helperText, children, fullWidth = true }: FieldShellProps) {
  return (
    <FormControl fullWidth={fullWidth} error={Boolean(errorText)}>
      <InputLabel htmlFor={id}>{label}</InputLabel>
      {children}
      <FormHelperText id={`${id}-helper`} error={Boolean(errorText)}>
        {errorText ?? helperText ?? ' '}
      </FormHelperText>
    </FormControl>
  );
}

export type AccessibleTextFieldProps = TextFieldProps & {
  id: string;
  label: string;
  errorText?: string;
};

export function AccessibleTextField({ id, label, errorText, helperText, ...props }: AccessibleTextFieldProps) {
  return (
    <TextFieldLike
      id={id}
      label={label}
      error={Boolean(errorText)}
      helperText={errorText ?? helperText}
      aria-describedby={`${id}-helper`}
      aria-invalid={Boolean(errorText)}
      {...props}
    />
  );
}

// Keep the import local to avoid pulling all of MUI into the helper module's public API.
import TextField from '@mui/material/TextField';
const TextFieldLike = TextField;

export type AccessibleSelectProps = Omit<SelectProps, 'error'> & {
  id: string;
  label: string;
  errorText?: string;
};
