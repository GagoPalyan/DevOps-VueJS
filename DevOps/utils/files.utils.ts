import { unzipSync } from 'fflate';
import type {
	FileDto,
	FitComponentFileDto as FileData,
} from '@devops/contracts-api';
import { BIN_EXTENSIONS } from '@/constants';
import type { AiFileInfo } from '@/types/ai.types';
import type {
	FileDiffContent,
	FileMetadata,
	FilesContent,
	FilesMetadata,
} from '@/types';

type FilesByPath = Map<string, { source?: FileData; target?: FileData }>;

const extractFileInfo = (
	path: string,
): { fileName: string; extension: string } => {
	const match = path.match(/([^/]+)\.([^/.]+)$/);
	return match
		? { fileName: match[0], extension: `.${match[2]}` }
		: { fileName: '', extension: '' };
};

const decodeBase64 = (content: string): string => atob(content);

const getNameFromPath = (path: string): string =>
	path.split('/').filter(Boolean).pop() || '';

const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
	let binary = '';
	// eslint-disable-next-line no-plusplus
	for (let i = 0; i < bytes.length; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary);
};

const extractFilesFromZipContent = (zipBase64: string): FileDto[] => {
	const binary = atob(zipBase64);
	const bytes = new Uint8Array(binary.length);
	// eslint-disable-next-line no-plusplus
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}

	const decompressed = unzipSync(bytes);

	const files = Object.entries(decompressed).map(([path, content]) => ({
		path,
		size: content.length,
		content: uint8ArrayToBase64(content),
	}));

	return files.filter((file) => !file.path.endsWith('/'));
};
const formatFileSize = (bytes: number): string => {
	const KILOBYTE = 1024;

	if (bytes === 0) return '0 Bytes';

	const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
	const i = Math.floor(Math.log(bytes) / Math.log(KILOBYTE));
	const value = bytes / KILOBYTE ** i;

	return `${value % 1 === 0 ? value : value.toFixed(2)} ${sizes[i]}`;
};

const getTypeFromFileName = (fileName: string): boolean => {
	const fileExtension = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();

	return BIN_EXTENSIONS.includes(fileExtension);
};

const getFileMetadata = (file: FileData, type = ''): FileMetadata => {
	const fileName = getNameFromPath(file.path);

	return {
		isBin: getTypeFromFileName(file.path),
		name: fileName,
		path: file.path,
		size: file.size,
		type,
	};
};

const getFilesMetadata = (files: FileData[], type = ''): FilesMetadata => {
	return files.reduce<FilesMetadata>((acc, file) => {
		const metadata = getFileMetadata(file, type);
		acc[metadata.name] = metadata;

		return acc;
	}, {});
};

const getFilesContent = (files: FileData[]): FilesContent => {
	return files.reduce<FilesContent>((acc, file) => {
		acc[getNameFromPath(file.path)] = decodeBase64(file.content ?? '');

		return acc;
	}, {});
};

const mergeSourceAndTargetFiles = (
	sourceFiles: FileData[],
	targetFiles: FileData[],
	type = '',
): FileDiffContent[] => {
	const filesByPath: FilesByPath = new Map();

	sourceFiles.forEach((source) => {
		filesByPath.set(source.path, { ...filesByPath.get(source.path), source });
	});
	targetFiles.forEach((target) => {
		filesByPath.set(target.path, { ...filesByPath.get(target.path), target });
	});

	return Array.from(filesByPath, ([path, { source, target }]) => {
		const file = target ?? source;
		const metadata = file
			? getFileMetadata(file, type)
			: {
					isBin: getTypeFromFileName(path),
					name: getNameFromPath(path),
					path,
					size: 0,
					type,
				};

		return {
			...metadata,
			size: Math.max(source?.size ?? 0, target?.size ?? 0),
			sourceContent: source?.content ? decodeBase64(source.content) : '',
			targetContent: target?.content ? decodeBase64(target.content) : '',
		};
	});
};

// TODO: Refactor to align this util with ComponentPage's transformFiles.
const transformAiGenerationFiles = (files: FileDto[]): AiFileInfo[] => {
	return files.map((file) => {
		const { fileName, extension } = extractFileInfo(file.path);
		const isBinary = getTypeFromFileName(file.path);
		const decoded = atob(file.content);

		return {
			path: file.path,
			name: fileName,
			extension,
			size: file.size || decoded.length,
			isBin: isBinary,
			content: decoded,
		};
	});
};

const getLineCount = (content: string): number => {
	if (!content) {
		return 0;
	}

	return content.split('\n').length;
};

const encodeBase64 = (value: string): string => {
	const utf8 = new TextEncoder().encode(value);
	let binary = '';
	utf8.forEach((byte) => {
		binary += String.fromCharCode(byte);
	});
	return btoa(binary);
};

export {
	extractFileInfo,
	getNameFromPath,
	formatFileSize,
	getFileMetadata,
	getFilesMetadata,
	getFilesContent,
	mergeSourceAndTargetFiles,
	getTypeFromFileName,
	transformAiGenerationFiles,
	extractFilesFromZipContent,
	encodeBase64,
	decodeBase64,
	getLineCount,
};
