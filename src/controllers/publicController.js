import { validationResult } from 'express-validator';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as contactRequests from '../models/contactRequests.js';
import * as projectModel from '../models/projects.js';

const resumePath = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../docs/William-Torman-SWE-Resume.pdf');

export async function home(req, res, next) {
  try {
    const featuredProjects = await projectModel.listFeaturedProjects();
    res.render('home', { title: 'William Torman | Software Engineer', projects: featuredProjects });
  } catch (error) {
    next(error);
  }
}

export function resume(req, res) {
  res.render('resume', { title: 'Resume | William Torman' });
}

export function resumePdf(req, res, next) {
  res.sendFile(resumePath, error => {
    if (error) next(error);
  });
}

export async function projects(req, res, next) {
  try {
    const allProjects = await projectModel.listProjects();
    res.render('projects/index', { title: 'Projects', projects: allProjects });
  } catch (error) {
    next(error);
  }
}

export async function showProject(req, res, next) {
  try {
    const project = await projectModel.findBySlug(req.params.slug);
    if (!project) {
      return res.status(404).render('error', {
        title: 'Project not found',
        message: 'That project does not exist.'
      });
    }
    res.render('projects/show', { title: project.title, project, errors: [] });
  } catch (error) {
    next(error);
  }
}

export function contactForm(req, res) {
  res.render('contact', { title: 'Contact', errors: [], values: {} });
}

export async function submitContact(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('contact', {
      title: 'Contact',
      errors: errors.array(),
      values: req.body
    });
  }

  try {
    await contactRequests.createRequest(req.session.user?.id ?? null, req.body.name, req.body.email, req.body.message);
    req.session.flash = 'Thanks for reaching out. Your message has been received.';
    res.redirect('/contact');
  } catch (error) {
    next(error);
  }
}
