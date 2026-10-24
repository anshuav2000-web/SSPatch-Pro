import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { licenseDownloadAuthMiddleware } from '../middleware/auth.js';

export const healthRouter = Router();

healthRouter.get('/health', (req: Request, res: Response) => {
  return res.json({
    status: 'healthy',
    product: 'SSPatch Pro Licensing System',
    version: '1.0.1',
    timestamp: new Date().toISOString(),
    supportedGrandMA3Versions: ['2.0.x', '2.1.x', '2.2.x', '2.3.x', '2.4.x'],
  });
});

healthRouter.get('/download/readme', (req: Request, res: Response) => {
  const readmePath = path.resolve(process.cwd(), 'plugin', 'README_HOW_TO_USE.txt');
  if (fs.existsSync(readmePath)) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="SSPatchPro_ReadMe_and_Guide.txt"');
    return res.sendFile(readmePath);
  }
  return res.status(404).send('Readme file not found');
});

// Protected plugin downloads - requires active license
healthRouter.get('/download/plugin-xml', licenseDownloadAuthMiddleware, (req: Request, res: Response) => {
  const xmlPath = path.resolve(process.cwd(), 'plugin', 'SSPatchPro.xml');
  if (fs.existsSync(xmlPath)) {
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', 'attachment; filename="SSPatchPro.xml"');
    return res.sendFile(xmlPath);
  }
  return res.status(404).send('Plugin XML not found');
});

healthRouter.get('/download/plugin-standalone-xml', licenseDownloadAuthMiddleware, (req: Request, res: Response) => {
  const xmlPath = path.resolve(process.cwd(), 'plugin', 'SSPatchPro_standalone.xml');
  if (fs.existsSync(xmlPath)) {
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', 'attachment; filename="SSPatchPro_standalone.xml"');
    return res.sendFile(xmlPath);
  }
  return res.status(404).send('Standalone XML not found');
});

healthRouter.get('/download/plugin-lua', licenseDownloadAuthMiddleware, (req: Request, res: Response) => {
  const luaPath = path.resolve(process.cwd(), 'plugin', 'SSPatchPro.lua');
  if (fs.existsSync(luaPath)) {
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="SSPatchPro.lua"');
    return res.sendFile(luaPath);
  }
  return res.status(404).send('Plugin Lua not found');
});

healthRouter.get('/download/plugin-zip', licenseDownloadAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const AdmZipModule = await import('adm-zip');
    // adm-zip often exports a constructor directly.
    const AdmZip = (AdmZipModule as any).default || AdmZipModule;
    const zip = new (AdmZip as any)();
    const pluginDir = path.resolve(process.cwd(), 'plugin');
    const xmlPath = path.join(pluginDir, 'SSPatchPro.xml');
    const luaPath = path.join(pluginDir, 'SSPatchPro.lua');
    const standaloneXmlPath = path.join(pluginDir, 'SSPatchPro_standalone.xml');
    const readmePath = path.join(pluginDir, 'README_HOW_TO_USE.txt');

    // 1. Files at root level
    if (fs.existsSync(xmlPath)) zip.addLocalFile(xmlPath, '');
    if (fs.existsSync(luaPath)) zip.addLocalFile(luaPath, '');
    if (fs.existsSync(standaloneXmlPath)) zip.addLocalFile(standaloneXmlPath, '');
    if (fs.existsSync(readmePath)) zip.addLocalFile(readmePath, '');

    // 2. Pre-structured grandMA3 folder tree for USB sticks: grandMA3/gma3_library/datapools/plugins/
    const ma3PluginPath = 'grandMA3/gma3_library/datapools/plugins';
    if (fs.existsSync(xmlPath)) zip.addLocalFile(xmlPath, ma3PluginPath);
    if (fs.existsSync(luaPath)) zip.addLocalFile(luaPath, ma3PluginPath);
    if (fs.existsSync(standaloneXmlPath)) zip.addLocalFile(standaloneXmlPath, ma3PluginPath);
    if (fs.existsSync(readmePath)) zip.addLocalFile(readmePath, ma3PluginPath);

    const zipBuffer = zip.toBuffer();
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="SSPatchPro_grandMA3_USB_Package.zip"');
    return res.send(zipBuffer);
  } catch (err: any) {
    return res.status(500).send('Error generating zip bundle: ' + err.message);
  }
});
