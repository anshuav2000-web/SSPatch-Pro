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
