export type DocumentType = "DNI" | "RUC" | "CE";

export type OriginChannel = "IN_PERSON" | "PHONE_CALL" | "WHATSAPP" | "WEB";

export type ProjectType =
  | "SANEAMIENTO"
  | "CONSTRUCCION"
  | "DISENO_INTERIOR"
  | "LICENCIA"
  | "OTRO";

export type ServiceStatus =
  | "IN_PROGRESS"
  | "READY_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type DispatchStatus = "SENT" | "FAILED";

export type ContactChannel = "IN_PERSON" | "PHONE_CALL" | "WHATSAPP" | "WEB";

export type DeliverableType =
  | "CAD_PLAN"
  | "VR_MODEL_360"
  | "SUNARP_FILE"
  | "MUNICIPAL_LICENSE"
  | "OTHER";

export type DeliverableStatus =
  | "PENDING_GENERATION"
  | "IN_REVIEW"
  | "SENT"
  | "SIGNED";

export type Customer = {
  id: number;
  documentType: DocumentType;
  documentNumber: string;
  legalName: string;
  phone: string | null;
  primaryEmail: string | null;
  address: string | null;
  district: string | null;
  originChannel: OriginChannel;
  active: boolean;
  whatsapp: string | null;
  projectType: ProjectType | null;
  referredBy: string | null;
  notes: string | null;
  photoUrl: string | null;
  driveFolderId?: string | null;
  driveFolderUrl?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ContractedService = {
  id: number;
  customerId: number;
  code: string;
  serviceName: string;
  contractDate: string;
  promisedDate: string;
  status: ServiceStatus;
  takenByUserId: number | null;
  takenByEmail: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SentDocument = {
  deliverableId: number;
  fileName: string;
};

export type Dispatch = {
  id: number;
  serviceId: number;
  recipientEmail: string;
  subject: string;
  driveFolderUrl: string | null;
  sentDocuments: SentDocument[];
  dispatchStatus: DispatchStatus;
  dispatchedBy: string | null;
  dispatchedAt: string;
  /** Token of the public tracking link /r/{token} that the dispatch email carries. */
  trackingToken: string;
  firstAccessedAt: string | null;
  responseDeadlineDate: string | null;
  responseReceivedAt: string | null;
};

export type ContactHistory = {
  id: number;
  customerId: number;
  channel: ContactChannel;
  summary: string;
  detail: string | null;
  contactDate: string;
  createdAt: string;
};

export type AuditLogEntry = {
  id: number;
  entityName: string;
  entityId: number;
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
  changedBy: string | null;
  changedAt: string;
};

export type Deliverable = {
  id: number;
  serviceId: number;
  type: DeliverableType;
  fileName: string;
  fileUrl: string;
  status: DeliverableStatus;
  uploadedAt: string;
};

export type CreateDeliverableRequest = {
  type: DeliverableType;
  fileName: string;
  fileUrl: string;
};

/** GET /deliverables: a deliverable plus where it belongs (service code, customer). */
export type DeliverableBoardItem = {
  id: number;
  serviceId: number;
  serviceCode: string;
  customerId: number;
  customerName: string;
  type: DeliverableType;
  fileName: string;
  fileUrl: string;
  status: DeliverableStatus;
  uploadedAt: string;
};

export type CreateCustomerRequest = {
  documentType: DocumentType;
  documentNumber: string;
  legalName: string;
  originChannel: OriginChannel;
  phone?: string;
  primaryEmail?: string;
  address?: string;
  district?: string;
  whatsapp?: string;
  projectType?: ProjectType;
  referredBy?: string;
  notes?: string;
  photoUrl?: string;
  driveFolderId?: string;
  driveFolderUrl?: string;
};

export type UpdateCustomerRequest = {
  documentType?: DocumentType;
  documentNumber?: string;
  legalName?: string;
  phone?: string;
  primaryEmail?: string;
  address?: string;
  district?: string;
  originChannel?: OriginChannel;
  whatsapp?: string;
  projectType?: ProjectType;
  referredBy?: string;
  notes?: string;
  photoUrl?: string;
  driveFolderId?: string;
  driveFolderUrl?: string;
};

export type CreateContactHistoryRequest = {
  channel: ContactChannel;
  summary: string;
  detail?: string;
  contactDate?: string;
};

export type CreateDispatchRequest = {
  recipientEmail: string;
  deliverableIds: number[];
  driveFolderUrl?: string;
  responseDeadlineDays?: number;
  senderEmail?: string;
};

export type Role = "ADMIN" | "EMPLOYEE";

export type User = {
  id: number;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
};

export type CreateUserRequest = {
  email: string;
  password: string;
  role: Role;
};

export type PagedResponse<T> = {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};
