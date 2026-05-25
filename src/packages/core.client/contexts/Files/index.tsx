// import React, { useContext, useState, useCallback } from 'react';
// import Papa from 'papaparse'; // For CSV
// import { XMLParser, XMLBuilder } from 'fast-xml-parser'; // For XML
// import { saveAs } from 'file-saver'; // For saving files

// const FilesContext = React.createContext();

// // --- Configuration ---
// const SUPPORTED_TYPES = {
//     JSON: 'application/json',
//     CSV: 'text/csv',
//     XML: 'application/xml',
//     // Add more types and their MIME types here if needed
// };

// const getFileTypeFromArrayBuffer = (arrayBuffer) => {
//     const uint8arr = new Uint8Array(arrayBuffer).subarray(0, 4);
//     let header = "";
//     for (let i = 0; i < uint8arr.length; i++) {
//       header += uint8arr[i].toString(16);
//     }
    
//     // Basic magic number checks (can be expanded)
//     if (header.startsWith("ffd8")) return 'image/jpeg'; // JPEG
//     if (header.startsWith("89504e47")) return 'image/png'; // PNG
//     if (header.startsWith("47494638")) return 'image/gif'; // GIF
//     if (header.startsWith("25504446")) return 'application/pdf'; // PDF
//     // Simple text-based checks (less reliable but a fallback)
//     // You might need more robust checks if relying solely on content
//     const textSample = new TextDecoder().decode(arrayBuffer.slice(0, 50)).trim().toLowerCase();
//     if (textSample.startsWith('{') || textSample.startsWith('[')) return SUPPORTED_TYPES.JSON;
//     if (textSample.startsWith('<')) return SUPPORTED_TYPES.XML;
//     // CSV is hard to detect reliably without ambiguity, often fallback to extension

//     return null; // Unknown
// };

// const getFileExtension = (filename) => {
//     return filename?.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2).toLowerCase() || '';
// };

// export const FilesContextProvider = ({ children }) => {
//     // State
//     const [originalFile, setOriginalFile] = useState(null); // The original File object
//     const [fileName, setFileName] = useState('');        // Original file name
//     const [fileType, setFileType] = useState(null);      // Detected/selected file type (e.g., 'JSON', 'CSV', 'XML')
//     const [fileMimeType, setFileMimeType] = useState(null); // Detected MIME type
//     const [parsedData, setParsedData] = useState(null);    // JS object/array representation of the file content
//     const [fileTextContent, setFileTextContent] = useState(''); // Raw text content
//     const [error, setError] = useState(null);
//     const [isLoading, setIsLoading] = useState(false);

//     // --- Internal Parsing Logic ---

//     const parseJson = useCallback((text) => {
//         try {
//             return JSON.parse(text);
//         } catch (err) {
//             console.error("JSON Parsing Error:", err);
//             throw new Error(`Invalid JSON format: ${err.message}`);
//         }
//     }, []);

//     const parseCsv = useCallback((text) => {
//         return new Promise((resolve, reject) => {
//             Papa.parse(text, {
//                 header: true, // Assumes first row is header
//                 skipEmptyLines: true,
//                 complete: (results) => {
//                     if (results.errors?.length > 0) {
//                         console.error("CSV Parsing Errors:", results.errors);
//                         // You might want to handle specific errors differently
//                         reject(new Error(`CSV Parsing Error: ${results.errors[0].message}`));
//                     } else {
//                         resolve(results.data); // Array of objects
//                     }
//                 },
//                 error: (err) => {
//                     console.error("CSV Parsing Fatal Error:", err);
//                     reject(new Error(`CSV Parsing Failed: ${err.message}`));
//                 }
//             });
//         });
//     }, []);

//     const parseXml = useCallback((text) => {
//         try {
//             // Options to preserve structure better if needed
//             const options = {
//                 ignoreAttributes: false,
//                 attributeNamePrefix: "@_", // Default, can change
//                 // arrayNodeName: "element", // Example if you want specific array wrapping
//             };
//             const parser = new XMLParser(options);
//             return parser.parse(text);
//         } catch (err) {
//             console.error("XML Parsing Error:", err);
//             throw new Error(`Invalid XML format: ${err.message}`);
//         }
//     }, []);

//     // --- Core Public Functions ---

//     /**
//      * Handles file selection from an input element.
//      * Reads the file, determines type, and triggers parsing.
//      */
//     const handleFileUpload = useCallback(async (event) => {
//         const file = event.target.files?.[0];
//         if (!file) {
//             setError('No file selected.');
//             return;
//         }

//         setIsLoading(true);
//         setError(null);
//         setOriginalFile(file);
//         setFileName(file.name);
//         setParsedData(null);
//         setFileTextContent('');
//         setFileType(null);
//         setFileMimeType(null);

//         const extension = getFileExtension(file.name);
//         let detectedMimeType = file.type; // Browser-provided MIME type
//         let determinedTypeKey = null; // 'JSON', 'CSV', or 'XML'

//         // Try to determine type from extension first (often reliable for user intent)
//         if (extension === 'json') determinedTypeKey = 'JSON';
//         else if (extension === 'csv') determinedTypeKey = 'CSV';
//         else if (extension === 'xml') determinedTypeKey = 'XML';

//         // If extension didn't match or no extension, try MIME type or content sniffing
//         if (!determinedTypeKey && !detectedMimeType) {
//            try {
//                 const buffer = await file.arrayBuffer();
//                 detectedMimeType = getFileTypeFromArrayBuffer(buffer);
//            } catch(err) {
//                 console.error("Error reading file buffer for type detection:", err)
//                 setError("Could not read file for type detection.")
//                 setIsLoading(false);
//                 return;
//            }
//         }

//         // Map MIME type back to our keys if necessary
//         if (!determinedTypeKey && detectedMimeType) {
//              for (const [key, mime] of Object.entries(SUPPORTED_TYPES)) {
//                  if (mime === detectedMimeType) {
//                      determinedTypeKey = key;
//                      break;
//                  }
//              }
//         }


//         // Final check if type is supported
//         if (!determinedTypeKey || !SUPPORTED_TYPES[determinedTypeKey]) {
//              setError(`Unsupported file type: "${extension || detectedMimeType || 'unknown'}". Supported types are: ${Object.keys(SUPPORTED_TYPES).join(', ')}`);
//              setIsLoading(false);
//              return;
//          }

//          setFileType(determinedTypeKey);
//          setFileMimeType(SUPPORTED_TYPES[determinedTypeKey]);


//         // Read file content as text
//         const reader = new FileReader();
//         reader.onload = async (e) => {
//             const text = e.target?.result;
//             if (typeof text !== 'string') {
//                 setError('Could not read file content as text.');
//                 setIsLoading(false);
//                 return;
//             }
//             setFileTextContent(text);

//             // Parse based on determined type
//             try {
//                 let parsedResult;
//                 switch (determinedTypeKey) {
//                     case 'JSON':
//                         parsedResult = parseJson(text);
//                         break;
//                     case 'CSV':
//                         parsedResult = await parseCsv(text);
//                         break;
//                     case 'XML':
//                         parsedResult = parseXml(text);
//                         break;
//                     default:
//                         // Should not happen due to earlier check, but good practice
//                         throw new Error("Parsing logic not implemented for this type.");
//                 }
//                 setParsedData(parsedResult);
//                 setError(null); // Clear previous errors on success
//             } catch (err) {
//                 setParsedData(null); // Clear data on parse error
//                 setError(`Failed to parse ${determinedTypeKey} file: ${err.message}`);
//             } finally {
//                 setIsLoading(false);
//             }
//         };

//         reader.onerror = (e) => {
//             setError('Error reading file: ' + e.target?.error);
//             setIsLoading(false);
//         };

//         reader.readAsText(file); // Read as text for all types initially

//     }, [parseJson, parseCsv, parseXml]); // Dependencies for useCallback

//     /**
//      * Saves data (usually the parsedData state) to a file.
//      * @param {object|array} dataToSave - The JS data to save. Defaults to current parsedData.
//      * @param {string} suggestedFilename - Filename suggestion. Defaults to original filename or generic.
//      * @param {'JSON'|'CSV'|'XML'} targetType - The format to save as. Defaults to current fileType.
//      */
//     const saveFile = useCallback((dataToSave = parsedData, suggestedFilename = fileName, targetType = fileType) => {
//         if (dataToSave === null || dataToSave === undefined) {
//             setError("No data available to save.");
//             console.error("Save attempt failed: No data.");
//             return;
//         }
//         if (!targetType || !SUPPORTED_TYPES[targetType]) {
//              setError(`Cannot save: Invalid target type "${targetType}".`);
//              console.error(`Save attempt failed: Invalid target type "${targetType}".`);
//              return;
//         }

//         setIsLoading(true);
//         setError(null);

//         try {
//             let fileContent = '';
//             const mimeType = SUPPORTED_TYPES[targetType];
//             let finalFilename = suggestedFilename || `data.${targetType.toLowerCase()}`;
//             // Ensure filename has the correct extension
//             if (!finalFilename.toLowerCase().endsWith(`.${targetType.toLowerCase()}`)) {
//                 finalFilename = `${finalFilename}.${targetType.toLowerCase()}`;
//             }


//             switch (targetType) {
//                 case 'JSON':
//                     fileContent = JSON.stringify(dataToSave, null, 2); // Pretty print JSON
//                     break;
//                 case 'CSV':
//                     // Papa.unparse expects an array of objects or an array of arrays.
//                     if (!Array.isArray(dataToSave)) {
//                         throw new Error("CSV data must be an array of objects or arrays.");
//                     }
//                     fileContent = Papa.unparse(dataToSave);
//                     break;
//                 case 'XML':
//                      // Ensure the data is in a format fast-xml-parser's builder can handle
//                      // Often requires a single root element if dataToSave is an array
//                     const builderOptions = {
//                          ignoreAttributes: false,
//                          attributeNamePrefix: "@_",
//                          format: true, // Pretty print XML
//                      };
//                     const builder = new XMLBuilder(builderOptions);
//                     // Might need adjustment based on how XML was parsed (root element handling)
//                     fileContent = builder.build(dataToSave);
//                     break;
//                 default:
//                      throw new Error(`Saving logic not implemented for type: ${targetType}`);

//             }

//             const blob = new Blob([fileContent], { type: `${mimeType};charset=utf-8` });
//             saveAs(blob, finalFilename);

//         } catch (err) {
//             setError(`Failed to prepare or save file as ${targetType}: ${err.message}`);
//             console.error("File saving error:", err);
//         } finally {
//             setIsLoading(false);
//         }

//     }, [parsedData, fileName, fileType]); // Dependencies for useCallback

//     /**
//      * Clears all file-related state.
//      */
//     const clearFileState = useCallback(() => {
//         setOriginalFile(null);
//         setFileName('');
//         setFileType(null);
//         setFileMimeType(null);
//         setParsedData(null);
//         setFileTextContent('');
//         setError(null);
//         setIsLoading(false);
//     }, []);


//     // --- Context Value ---
//     const value = {
//         // State
//         originalFile,
//         fileName,
//         fileType,     // 'JSON', 'CSV', 'XML'
//         fileMimeType, // 'application/json', etc.
//         parsedData,
//         fileTextContent,
//         error,
//         isLoading,
//         supportedTypes: Object.keys(SUPPORTED_TYPES), // Expose supported type keys

//         // Actions
//         handleFileUpload,
//         saveFile,
//         clearFileState,

//         // You could add specific parsing functions if needed externally
//         // parseJson, parseCsv, parseXml
//     };

//     return (
//         <FilesContext.Provider value={value}>
//             {children}
//         </FilesContext.Provider>
//     );
// };

// export const useFilesContext = () => {
//     const context = useContext(FilesContext);
//     if (!context) {
//         throw new Error('useFilesContext must be used within a FilesContextProvider');
//     }
//     return context;
// };
