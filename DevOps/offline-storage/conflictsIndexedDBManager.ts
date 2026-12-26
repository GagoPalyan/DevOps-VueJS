import { CommitComponentsBodyItemPlatformTypeEnum } from '@devops/contracts-api';
import type { CommitComponent } from '@/api/modules/branches/commits';
import type { ComponentMetadata, FileMetadata } from './types';
import {
	clearStores,
	handleRequest,
	handleVoidRequest,
	openConflictsDB,
	withTransactionStore,
} from './indexedDBHelpers';
import {
	CONFLICTS_DB_COMPONENTS_STORE_NAME,
	CONFLICTS_DB_FILES_STORE_NAME,
} from './constants';

export const conflictsIndexedDBManager = {
	async saveComponent(
		conflictId: string,
		metadata: ComponentMetadata,
	): Promise<void> {
		return withTransactionStore(
			CONFLICTS_DB_COMPONENTS_STORE_NAME,
			'readwrite',
			(store) => {
				return handleVoidRequest(store.put({ conflictId, ...metadata }));
			},
		);
	},

	async getComponent(conflictId: string): Promise<ComponentMetadata> {
		return withTransactionStore(
			CONFLICTS_DB_COMPONENTS_STORE_NAME,
			'readonly',
			(store) => {
				return handleRequest(store.get(conflictId));
			},
		);
	},

	async updateComponentStatus(
		conflictId: string,
		isResolved: boolean,
	): Promise<void> {
		return withTransactionStore(
			CONFLICTS_DB_COMPONENTS_STORE_NAME,
			'readwrite',
			async (store) => {
				const component = await handleRequest(store.get(conflictId));
				if (!component) throw new Error('Component not found.');
				component.isResolved = isResolved;
				return handleVoidRequest(store.put(component));
			},
		);
	},

	async getComponentStatus(conflictId: string): Promise<boolean | null> {
		return withTransactionStore(
			CONFLICTS_DB_COMPONENTS_STORE_NAME,
			'readonly',
			async (store) => {
				const component = await handleRequest(store.get(conflictId));
				return component?.isResolved ?? null;
			},
		);
	},

	async getFiles(
		conflictId: string,
		modifiedComponentId: string,
	): Promise<FileMetadata[]> {
		return withTransactionStore(
			CONFLICTS_DB_FILES_STORE_NAME,
			'readonly',
			(store) => {
				const index = store.index('conflictId_modifiedComponentId');
				return handleRequest(index.getAll([conflictId, modifiedComponentId]));
			},
		);
	},

	async saveFiles(
		conflictId: string,
		modifiedComponentId: string,
		files: { filePath: string; fileData: FileMetadata }[],
	): Promise<void> {
		return withTransactionStore(
			CONFLICTS_DB_FILES_STORE_NAME,
			'readwrite',
			async (store) => {
				await Promise.all(
					files.map(({ filePath, fileData }) => {
						const fileObject = {
							conflictId,
							modifiedComponentId,
							filePath,
							...fileData,
						};
						return handleVoidRequest(store.put(fileObject));
					}),
				);
			},
		);
	},

	async getFile(
		conflictId: string,
		modifiedComponentId: string,
		filePath: string,
	): Promise<FileMetadata | undefined> {
		return withTransactionStore(
			CONFLICTS_DB_FILES_STORE_NAME,
			'readonly',
			(store) => {
				return handleRequest(
					store.get([conflictId, modifiedComponentId, filePath]),
				);
			},
		);
	},

	async updateFileModifiedValue(
		conflictId: string,
		modifiedComponentId: string,
		filePath: string,
		modifiedContent: string,
	): Promise<void> {
		return withTransactionStore(
			CONFLICTS_DB_FILES_STORE_NAME,
			'readwrite',
			async (store) => {
				const file = await handleRequest(
					store.get([conflictId, modifiedComponentId, filePath]),
				);
				if (!file) throw new Error('File not found.');
				file.modifiedContent = modifiedContent;
				file.isChanged = true;
				return handleVoidRequest(store.put(file));
			},
		);
	},

	async getAllResolvedComponentsCommitData(): Promise<CommitComponent[]> {
		const db = await openConflictsDB();
		const transaction = db.transaction(
			[CONFLICTS_DB_COMPONENTS_STORE_NAME, CONFLICTS_DB_FILES_STORE_NAME],
			'readonly',
		);

		const componentsStore = transaction.objectStore(
			CONFLICTS_DB_COMPONENTS_STORE_NAME,
		);
		const filesStore = transaction.objectStore(CONFLICTS_DB_FILES_STORE_NAME);

		const components = await handleRequest(componentsStore.getAll());
		const resolvedComponents = components.filter(
			(component) => component.isResolved,
		);

		const filesArrays = await Promise.all(
			resolvedComponents.map((component) => {
				const { conflictId, source } = component;
				const modifiedComponentId = source.componentVersionId.toString();
				const index = filesStore.index('conflictId_modifiedComponentId');
				return handleRequest(index.getAll([conflictId, modifiedComponentId]));
			}),
		);

		return resolvedComponents.map((component, index) => ({
			name: component.name,
			type: component.type,
			label: component.label,
			// TODO-V2: check platform type later
			platformType: CommitComponentsBodyItemPlatformTypeEnum.Salesforce,
			files: filesArrays[index].map((file) => ({
				path: file.path,
				// TODO: Replace with encodeBase64() utility.
				content: btoa(
					decodeURIComponent(encodeURIComponent(file.modifiedContent)),
				),
			})),
		}));
	},

	async clearDatabase(): Promise<void> {
		return clearStores([
			CONFLICTS_DB_COMPONENTS_STORE_NAME,
			CONFLICTS_DB_FILES_STORE_NAME,
		]);
	},

	async isDatabaseNotEmpty(): Promise<boolean> {
		const db = await openConflictsDB();
		const transaction = db.transaction(
			[CONFLICTS_DB_COMPONENTS_STORE_NAME, CONFLICTS_DB_FILES_STORE_NAME],
			'readonly',
		);

		const checkStore = async (storeName: string): Promise<boolean> => {
			const store = transaction.objectStore(storeName);
			const count = await handleRequest(store.count());
			return count > 0;
		};

		const [componentsHasData, filesHasData] = await Promise.all([
			checkStore(CONFLICTS_DB_COMPONENTS_STORE_NAME),
			checkStore(CONFLICTS_DB_FILES_STORE_NAME),
		]);

		return componentsHasData || filesHasData;
	},
};
