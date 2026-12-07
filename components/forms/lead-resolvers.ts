import {zodResolver} from '@hookform/resolvers/zod';
import {calculationFormSchema, modalFormSchema} from '@/lib/validation';

export const resolveCalculationForm = zodResolver(calculationFormSchema);
export const resolveModalForm = zodResolver(modalFormSchema);
