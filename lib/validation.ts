import {z} from 'zod';
import {isUzbekPhone, normalizePhone} from './phone';

export const locales = ['ru', 'uz', 'en', 'zh'] as const;

const shortText = z.string().trim().min(1, {message: 'required'}).max(120, {message: 'tooLong'});
const personName = z.string().trim().min(3, {message: 'name'}).max(120, {message: 'tooLong'});
const phone = z
  .string()
  .trim()
  .min(1, {message: 'required'})
  .max(32, {message: 'phone'})
  .refine(isUzbekPhone, {message: 'phone'})
  .transform(normalizePhone);
const consent = z
  .boolean()
  .refine((value) => value, {message: 'consent'})
  .transform(() => true as const);

const commonLead = {
  locale: z.enum(locales),
  phone,
  consent,
  pageUrl: z.url().max(2048),
  utm: z.record(z.string().max(64), z.string().max(256)).optional(),
  website: z.string().max(200).optional().default('')
};

export const modalLeadSchema = z
  .object({
    source: z.literal('modal'),
    ...commonLead,
    fullName: personName
  })
  .strict();

export const calculationLeadSchema = z
  .object({
    source: z.literal('calculation'),
    ...commonLead,
    company: shortText,
    contactName: personName,
    email: z.email({message: 'email'}).max(160, {message: 'tooLong'})
  })
  .strict();

export const leadSchema = z.discriminatedUnion('source', [modalLeadSchema, calculationLeadSchema]);

export const modalFormSchema = modalLeadSchema.pick({
  fullName: true,
  phone: true,
  consent: true,
  website: true
});

export const calculationFormSchema = calculationLeadSchema.pick({
  company: true,
  contactName: true,
  phone: true,
  email: true,
  consent: true,
  website: true
});

export type Lead = z.output<typeof leadSchema>;
export type ModalLead = z.output<typeof modalLeadSchema>;
export type CalculationLead = z.output<typeof calculationLeadSchema>;
export type ModalFormInput = z.input<typeof modalFormSchema>;
export type ModalFormValues = z.output<typeof modalFormSchema>;
export type CalculationFormInput = z.input<typeof calculationFormSchema>;
export type CalculationFormValues = z.output<typeof calculationFormSchema>;
