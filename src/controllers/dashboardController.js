import { validationResult } from 'express-validator';
import * as contactRequests from '../models/contactRequests.js';
import * as projectModel from '../models/projects.js';
import * as userModel from '../models/users.js';
import { slugify } from '../utils/slugify.js';

function projectFromBody(body) {
  return {
    title: body.title,
    slug: slugify(body.title),
    summary: body.summary,
    description: body.description,
    technology: body.technology,
    projectUrl: body.projectUrl || null,
    featured: body.featured === 'on'
  };
}

export async function index(req, res, next) {
  try {
    const canManage = req.session.user.role === 'admin' || req.session.user.role === 'moderator';
    const [requests, users, projects] = await Promise.all([
      canManage
        ? contactRequests.listAll()
        : contactRequests.listForUser(req.session.user.id),
      req.session.user.role === 'admin' ? userModel.listUsers() : Promise.resolve([]),
      req.session.user.role === 'admin' ? projectModel.listProjects() : Promise.resolve([])
    ]);
    res.render('dashboard/index', { title: 'Dashboard', requests, users, projects });
  } catch (error) {
    next(error);
  }
}

export async function showRequest(req, res, next) {
  try {
    if (!validationResult(req).isEmpty()) {
      return res.status(404).render('error', {
        title: 'Contact request not found',
        message: 'That request does not exist or you do not have permission to view it.'
      });
    }

    // Load through the model, then enforce ownership (or staff access) before rendering.
    const request = await contactRequests.findById(req.params.id);
    const currentUser = req.session.user;
    const isStaff = ['admin', 'moderator'].includes(currentUser.role);
    if (!request || (!isStaff && request.user_id !== currentUser.id)) {
      return res.status(404).render('error', {
        title: 'Contact request not found',
        message: 'That request does not exist or you do not have permission to view it.'
      });
    }

    const history = await contactRequests.listHistory(request.id);
    // Pass the data and staff flag the EJS template needs to render this page.
    res.render('dashboard/request', {
      title: 'Contact request',
      request,
      history,
      isStaff
    });
  } catch (error) {
    next(error);
  }
}

export async function createProject(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('error', {
      title: 'Invalid project',
      message: 'Please provide all required project fields.'
    });
  }

  try {
    await projectModel.createProject(projectFromBody(req.body));
    res.redirect('/dashboard');
  } catch (error) {
    next(error);
  }
}

export async function updateProject(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('error', {
      title: 'Invalid project',
      message: 'Please provide all required project fields.'
    });
  }

  try {
    await projectModel.updateProject(req.params.id, projectFromBody(req.body));
    res.redirect('/dashboard');
  } catch (error) {
    next(error);
  }
}

export async function deleteProject(req, res, next) {
  try {
    await projectModel.deleteProject(req.params.id);
    res.redirect('/dashboard');
  } catch (error) {
    next(error);
  }
}

export async function updateUserRole(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('error', {
      title: 'Invalid role',
      message: 'Choose a valid user role.'
    });
  }

  try {
    await userModel.updateRole(req.body.role, req.params.id);
    res.redirect('/dashboard');
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('error', {
      title: 'Invalid user',
      message: 'Choose a valid user account.'
    });
  }

  if (String(req.params.id) === String(req.session.user.id)) {
    return res.status(400).render('error', {
      title: 'Cannot delete your account',
      message: 'You cannot delete the account you are currently using.'
    });
  }

  try {
    const deletedUser = await userModel.deleteUser(req.params.id);
    if (!deletedUser) {
      return res.status(404).render('error', {
        title: 'User not found',
        message: 'That user account no longer exists.'
      });
    }
    res.redirect('/dashboard#users');
  } catch (error) {
    next(error);
  }
}

export async function updateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('error', {
      title: 'Invalid request update',
      message: 'Choose a valid status and response.'
    });
  }

  try {
    await contactRequests.updateRequest(
      req.params.id,
      req.body.status,
      req.body.response || null,
      req.session.user.id
    );
    res.redirect(`/dashboard/requests/${req.params.id}`);
  } catch (error) {
    next(error);
  }
}
